import {
  Gemma4ForConditionalGeneration,
  AutoProcessor,
  TextStreamer,
  env,
  load_image,
} from "@huggingface/transformers";
import type { ModelBackend, GenerateOptions } from "@kessler/gemma-agent";
import { log } from "@/shared/logger";
import { MODELS, DEFAULT_MODEL_ID, type ModelId } from "@/shared/models";

declare const chrome: {
  runtime: {
    getURL(path: string): string;
  };
};

const SPECIAL_TOKENS = new Set([
  "<eos>",
  "<bos>",
  "<end_of_turn>",
  "<start_of_turn>",
  "<|turn>",
  "<turn|>",
  "<|tool>",
  "<tool|>",
  "<|tool_call>",
  "<tool_call|>",
  "<|tool_response>",
  "<tool_response|>",
  "<|channel>",
  "<channel|>",
  "<|think|>",
  "<|image|>",
  '<|"|>',
]);

const RECOVERABLE_WEBGPU_ERROR_MARKERS = [
  "ortrun",
  "onnxruntime::webgpu",
  "gpubuffer",
  "mapasync",
  "failed to download data from buffer",
  "external instance reference no longer exists",
  "device lost",
  "gpu device",
];

const RUNTIME_CONTEXT_LIMIT = 3072;
const MAX_INPUT_TOKENS = 2560;
const MAX_NEW_TOKENS = 256;
const MODEL_DOWNLOAD_PROGRESS_CEILING = 90;

function errorToString(error: unknown): string {
  if (error instanceof Error) {
    return error.name + ": " + error.message + "\n" + (error.stack ?? "");
  }
  return String(error);
}

export function isRecoverableWebGPUError(error: unknown): boolean {
  const message = errorToString(error).toLowerCase();
  return RECOVERABLE_WEBGPU_ERROR_MARKERS.some((marker) =>
    message.includes(marker),
  );
}

export class WebGPURuntimeError extends Error {
  constructor(readonly originalError: unknown) {
    super(
      "The browser GPU context was reset while the local model was running.",
    );
    this.name = "WebGPURuntimeError";
  }
}

function stripSpecialTokens(text: string): string {
  let result = text;
  for (const token of SPECIAL_TOKENS) {
    if (result.includes(token)) {
      result = result.split(token).join("");
    }
  }
  return result;
}

function getInputTokenCount(inputs: any): number | null {
  const inputIds = inputs?.input_ids;
  if (typeof inputIds?.size === "number") {
    return inputIds.size;
  }
  if (Array.isArray(inputIds?.dims)) {
    return inputIds.dims.reduce((total: number, value: number) => total * value, 1);
  }
  return null;
}

// Configure ONNX Runtime to load backend files locally instead of from CDN
if (!env.backends.onnx.wasm) {
  throw new Error("ONNX WASM backend is not available");
}
env.allowLocalModels = false;
env.backends.onnx.wasm.wasmPaths = chrome.runtime.getURL("ort/");

type StatusCallback = (
  status: "loading" | "ready" | "error",
  progress?: number,
  error?: string,
) => void;

export class GemmaModelHost implements ModelBackend {
  private model: InstanceType<typeof Gemma4ForConditionalGeneration> | null =
    null;
  private processor: Awaited<
    ReturnType<typeof AutoProcessor.from_pretrained>
  > | null = null;
  private loading = false;
  private currentModelId: ModelId | null = null;
  private loadingModelId: ModelId | null = null;
  private selectedModelId: ModelId = DEFAULT_MODEL_ID;
  private onStatus: StatusCallback;
  private abortController: AbortController | null = null;
  private loadingPromise: Promise<void> | null = null;

  constructor(onStatus: StatusCallback) {
    this.onStatus = onStatus;
  }

  async load(modelId: ModelId = DEFAULT_MODEL_ID): Promise<void> {
    log.info(
      "load() called:",
      modelId,
      "| current:",
      this.currentModelId,
      "| hasModel:",
      !!this.model,
      "| loading:",
      this.loading,
    );
    this.selectedModelId = modelId;
    if (this.model && this.currentModelId === modelId) {
      this.onStatus("ready");
      return;
    }
    if (this.loadingPromise) {
      if (this.loadingModelId === modelId) {
        log.info("Joining in-flight model load:", modelId);
        return this.loadingPromise;
      }
      log.warn(
        "Waiting for in-flight model load before switching:",
        this.loadingModelId,
        "->",
        modelId,
      );
      await this.loadingPromise.catch(() => undefined);
      return this.load(modelId);
    }
    if (this.model && this.currentModelId !== modelId) {
      log.info("Unloading current model before switching");
      await this.unload();
      log.info("Unload complete");
    }
    const loadPromise = this.loadModel(modelId);
    this.loadingPromise = loadPromise;
    try {
      await loadPromise;
    } finally {
      if (this.loadingPromise === loadPromise) {
        this.loadingPromise = null;
      }
    }
  }

  private async loadModel(modelId: ModelId): Promise<void> {
    this.loading = true;
    this.loadingModelId = modelId;

    const config = MODELS[modelId];
    const loadStartedAt = performance.now();
    log.info("Starting from_pretrained for:", config.hfModelId);
    this.onStatus("loading", 0);
    const fileProgress = new Map<string, number>();
    let lastReportedProgress = -1;

    const progress_callback = (info: {
      status: string;
      file?: string;
      progress?: number;
    }) => {
      if (info.status === "progress" && info.file != null) {
        fileProgress.set(info.file, info.progress ?? 0);
        const values = [...fileProgress.values()];
        const overall = Math.min(MODEL_DOWNLOAD_PROGRESS_CEILING, Math.round(
          values.reduce((a, b) => a + b, 0) / Math.max(values.length, 1),
        ));
        if (overall !== lastReportedProgress) {
          lastReportedProgress = overall;
          this.onStatus("loading", overall);
        }
      } else if (info.status === "done" && info.file != null) {
        fileProgress.set(info.file, 100);
      }
    };

    try {
      const [model, processor] = await Promise.all([
        Gemma4ForConditionalGeneration.from_pretrained(config.hfModelId, {
          dtype: config.dtype,
          device: "webgpu",
          progress_callback,
        }),
        AutoProcessor.from_pretrained(config.hfModelId),
      ]);

      this.model = model as InstanceType<typeof Gemma4ForConditionalGeneration>;
      this.processor = processor;
      this.currentModelId = modelId;
      this.loadingModelId = null;
      this.contextLimit = Math.min(config.contextLimit, RUNTIME_CONTEXT_LIMIT);
      this.onStatus("loading", 95);
      await this.warmup();
      this.onStatus("loading", 98);
      this.loading = false;
      log.info(
        "Model ready:",
        modelId,
        Math.round(performance.now() - loadStartedAt),
        "ms",
      );
      this.onStatus("ready");
    } catch (e) {
      this.loading = false;
      this.loadingModelId = null;
      this.onStatus("error", undefined, String(e));
      throw e;
    }
  }

  private async warmup(): Promise<void> {
    if (!this.model || !this.processor) return;
    const tokenizer = this.processor.tokenizer;
    if (!tokenizer) return;
    try {
      const inputs = tokenizer("Hello", {
        add_special_tokens: false,
        return_tensor: true,
      });
      const startedAt = performance.now();
      await this.model.generate({
        ...inputs,
        max_new_tokens: 1,
        do_sample: false,
        num_beams: 1,
        use_cache: true,
      });
      log.info("Warmup complete:", Math.round(performance.now() - startedAt), "ms");
    } catch (e) {
      log.warn("Warmup failed:", e);
    }
  }

  async unload(): Promise<void> {
    log.info("unload() called, hasModel:", !!this.model);
    if (this.model) {
      log.info("Disposing model...");
      try {
        await this.model.dispose();
        log.info("Model disposed");
      } catch (e) {
        log.warn("Model dispose failed:", e);
      } finally {
        this.model = null;
      }
    }
    this.processor = null;
    this.currentModelId = null;
    this.loading = false;
    this.loadingPromise = null;
  }

  getCurrentModelId(): ModelId | null {
    return this.currentModelId ?? this.loadingModelId ?? this.selectedModelId;
  }

  abort(): void {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
  }

  async generateRaw(
    prompt: string,
    options?: GenerateOptions,
  ): Promise<string> {
    if (!this.model || !this.processor) {
      throw new Error("Model not loaded");
    }
    const tokenizer = this.processor.tokenizer;
    if (!tokenizer) {
      throw new Error("Tokenizer not loaded");
    }

    log.debug(
      "Prompt length:",
      prompt.length,
      "hasImage:",
      !!options?.media?.some((item) => item.type === "image"),
    );

    log.debug("Step 1: tokenizing");
    let inputs: any;
    try {
      const imageAttachment = options?.media?.find((item) => item.type === "image");
      if (imageAttachment) {
        const image = await load_image(imageAttachment.content);
        inputs = await this.processor(prompt, image, null, {
          add_special_tokens: false,
        });
      } else {
        inputs = tokenizer(prompt, {
          add_special_tokens: false,
          return_tensor: true,
        });
      }
    } catch (e) {
      log.error("FAILED at tokenization:", e);
      throw e;
    }

    const inputTokenCount = getInputTokenCount(inputs);
    log.debug("Prompt tokens:", inputTokenCount ?? "unknown");
    if (inputTokenCount != null && inputTokenCount > MAX_INPUT_TOKENS) {
      throw new Error(
        `Prompt is too large for stable local WebGPU inference (${inputTokenCount} tokens). Clear the chat context or ask for a narrower page section.`,
      );
    }

    log.debug("Step 2: creating streamer");
    let rawResult = "";
    let insideThinking = false;
    let insideToolCall = false;
    let pendingChunk = "";
    let lastChunkFlushAt = performance.now();
    const flushPendingChunk = () => {
      if (!pendingChunk) return;
      options?.onChunk?.(pendingChunk);
      pendingChunk = "";
      lastChunkFlushAt = performance.now();
    };
    const emitChunk = (text: string) => {
      pendingChunk += text;
      const elapsed = performance.now() - lastChunkFlushAt;
      if (pendingChunk.length >= 48 || elapsed >= 40 || /[\n.!?]\s*$/.test(pendingChunk)) {
        flushPendingChunk();
      }
    };
    let streamer: InstanceType<typeof TextStreamer>;
    try {
      streamer = new TextStreamer(tokenizer, {
        skip_prompt: true,
        skip_special_tokens: false,
        callback_function: (text: string) => {
          rawResult += text;

          // Track thinking blocks
          if (text.includes("<|channel>")) {
            insideThinking = true;
            return;
          }
          if (text.includes("<channel|>")) {
            insideThinking = false;
            return;
          }
          if (insideThinking) {
            const clean = text.replace(/^thought\n?/, "");
            if (clean) options?.onThinkingChunk?.(clean);
            return;
          }

          // Track tool call blocks
          if (text.includes("<|tool_call>")) insideToolCall = true;
          if (
            text.includes("<tool_call|>") ||
            text.includes("<tool_response|>")
          ) {
            insideToolCall = false;
            return;
          }
          if (insideToolCall || text.includes("<|tool_response>")) return;

          const clean = stripSpecialTokens(text);
          if (clean) emitChunk(clean);
        },
      });
    } catch (e) {
      log.error("FAILED at streamer creation:", e);
      throw e;
    }

    log.debug("Step 3: generating");
    const generationAbortController = new AbortController();
    const generationStartedAt = performance.now();
    this.abortController = generationAbortController;
    try {
      await this.model.generate({
        ...inputs,
        max_new_tokens: Math.min(options?.maxTokens ?? MAX_NEW_TOKENS, MAX_NEW_TOKENS),
        do_sample: false,
        num_beams: 1,
        use_cache: true,
        streamer,
        stopping_criteria: [
          (inputIds: unknown[]) =>
            new Array(Array.isArray(inputIds) ? inputIds.length : 1).fill(
              generationAbortController.signal.aborted,
            ),
        ],
      });
      flushPendingChunk();
      if (generationAbortController.signal.aborted) {
        log.info("Generation aborted by user");
        return rawResult;
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") {
        flushPendingChunk();
        log.info("Generation aborted by user");
        return rawResult;
      }
      if (isRecoverableWebGPUError(e)) {
        log.warn(
          "Recoverable WebGPU runtime failure. Unloading stale model:",
          e,
        );
        await this.unload();
        this.onStatus(
          "error",
          undefined,
          "The browser GPU context was reset. The current model instance was unloaded.",
        );
        throw new WebGPURuntimeError(e);
      }
      log.error("FAILED at model.generate():", e);
      throw e;
    } finally {
      this.abortController = null;
    }

    log.info(
      "Generation complete:",
      Math.round(performance.now() - generationStartedAt),
      "ms",
      rawResult.length,
      "chars",
    );
    log.debug("Raw output:", rawResult.slice(0, 300));
    return rawResult;
  }

  contextLimit = 128_000;

  countTokens(text: string): number {
    if (!this.processor) {
      throw new Error("Cannot count tokens: model not loaded");
    }
    const tokenizer = this.processor.tokenizer;
    if (!tokenizer) {
      throw new Error("Cannot count tokens: tokenizer not loaded");
    }
    const { input_ids } = tokenizer(text, { add_special_tokens: false });
    return input_ids.size;
  }

  isLoaded(): boolean {
    return this.model !== null && this.processor !== null;
  }

  isLoading(): boolean {
    return this.loading;
  }
}
