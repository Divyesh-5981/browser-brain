import type { Message } from "@/shared/messages";
import { Agent, image } from "@kessler/gemma-agent";
import type { ToolDefinition, ToolResultValue } from "@kessler/gemma-agent";
import { TOOL_DEFINITIONS } from "@/shared/tool-definitions";
import {
  GemmaModelHost,
  WebGPURuntimeError,
  isRecoverableWebGPUError,
} from "@/offscreen/model-host";
import { log } from "@/shared/logger";
import { DEFAULT_MODEL_ID, type ModelId } from "@/shared/models";

type GPUAdapterLike = {
  features: { has(feature: string): boolean };
  info?: {
    vendor?: string;
    architecture?: string;
    device?: string;
  };
  requestDevice(): Promise<{ destroy(): void }>;
};

type NavigatorWithGPU = Navigator & {
  gpu?: {
    requestAdapter(): Promise<GPUAdapterLike | null>;
  };
};

declare const chrome: {
  runtime: {
    sendMessage(message: unknown): Promise<unknown>;
    onMessage: {
      addListener(listener: (message: Message) => unknown): void;
    };
  };
};

function getCountry(): string {
  const locale = navigator.language || "en-US";
  const region = locale.split("-")[1];
  if (!region) return "unknown";
  try {
    const displayNames = new Intl.DisplayNames([locale], { type: "region" });
    const country = displayNames.of(region);
    return country ?? "unknown";
  } catch {
    // Intl.DisplayNames may not be supported in all environments
    // or the region code may be invalid
    return "unknown";
  }
}

function buildSystemPrompt(pageContext?: string, fastMode = false): string {
  const now = new Date();
  const date = now.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const time = now.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const country = getCountry();

  const lines = [
    `date: ${date}`,
    `time: ${time}`,
    `location: ${country}`,
    "",
    "You are Browser Brain, a browser assistant running inside a Chrome extension.",
    "Your tools are connected to the page the user is chatting from. They require no URL or target — they act on that page directly.",
    "For page summaries, use the provided snapshot directly when enough. If it is truncated or incomplete, call read_page_content with selector body and format text before answering.",
    "For browser actions, use visible actions from the snapshot. If unsure, call find_page_elements, then click_element or type_text with visible text/label or selector.",
    "Be concise.",
  ];

  if (fastMode) {
    lines.push(
      "Fast mode is enabled: prioritize first useful answer latency, avoid unnecessary tool calls, use at most one tool unless required, and keep answers under 120 words unless the user asks for detail.",
    );
  }

  if (pageContext) {
    lines.push(
      "A snapshot of the current page text is included below. Answer questions from it directly. Only call read_page_content if the snapshot is truncated and you need more, or if you need specific HTML structure.",
      "",
      "--- PAGE SNAPSHOT ---",
      pageContext,
    );
  } else {
    lines.push(
      "When the user asks about page content, use your tools — do not ask for a link or source.",
    );
  }

  return lines.join("\n");
}

// ===== WebGPU Diagnostic (run via message: { type: 'webgpu:diagnose' }) =====
async function runWebGPUDiagnostic() {
  const gpu = (navigator as NavigatorWithGPU).gpu;
  const hasGPU = !!gpu;
  log.info("navigator.gpu exists:", hasGPU);
  if (!gpu) {
    log.error("navigator.gpu NOT available in offscreen document");
    return false;
  }
  try {
    const adapter = await gpu.requestAdapter();
    if (!adapter) {
      log.error("navigator.gpu.requestAdapter() returned null");
      return false;
    }
    log.info("WebGPU adapter:", {
      vendor: adapter.info?.vendor,
      architecture: adapter.info?.architecture,
      device: adapter.info?.device,
    });
    const device = await adapter.requestDevice();
    log.info("WebGPU device created successfully");
    device.destroy();
    return true;
  } catch (e) {
    log.error("WebGPU init failed:", e);
    return false;
  }
}

log.info("Offscreen document initializing");

// Model host — auto-load on startup
const modelHost = new GemmaModelHost((status, progress, error) => {
  chrome.runtime.sendMessage({
    type: "model:status",
    status,
    modelId: modelHost.getCurrentModelId() ?? undefined,
    progress,
    error,
  } satisfies Message);
});

// Pending tool results keyed by requestId
const pendingToolResults = new Map<
  string,
  { resolve: (result: unknown) => void; timeoutId: number }
>();
let requestIdCounter = 0;

const TOOL_EXECUTION_TIMEOUT = 120000; // 2 minutes

function normalizeToolResult(
  toolName: string,
  result: unknown,
): Record<string, ToolResultValue> {
  if (!result || typeof result !== "object" || Array.isArray(result)) {
    return { result: String(result) };
  }

  const normalized: Record<string, ToolResultValue> = {};
  for (const [key, value] of Object.entries(result)) {
    if (
      toolName === "take_screenshot" &&
      key === "screenshot" &&
      typeof value === "string"
    ) {
      normalized[key] = image(value);
    } else if (
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      normalized[key] = value;
    } else {
      normalized[key] = JSON.stringify(value);
    }
  }
  return normalized;
}

function createTools(tabId: number): ToolDefinition[] {
  return TOOL_DEFINITIONS.map((def) => ({
    ...def,
    async execute(
      args: Record<string, unknown>,
    ): Promise<Record<string, ToolResultValue>> {
      const requestId = `tool_${++requestIdCounter}`;
      log.info("Executing tool:", def.name, JSON.stringify(args));

      const resultPromise = new Promise<unknown>((resolve, reject) => {
        const timeoutId = window.setTimeout(() => {
          pendingToolResults.delete(requestId);
          reject(
            new Error(
              `Tool ${def.name} execution timed out after ${TOOL_EXECUTION_TIMEOUT}ms`,
            ),
          );
        }, TOOL_EXECUTION_TIMEOUT);

        pendingToolResults.set(requestId, { resolve, timeoutId });
      });

      chrome.runtime.sendMessage({
        type: "tool:execute",
        tabId,
        requestId,
        call: { name: def.name, arguments: args },
      } satisfies Message);

      try {
        const result = await resultPromise;
        log.debug(
          "Tool result:",
          def.name,
          JSON.stringify(result).slice(0, 200),
        );
        return normalizeToolResult(def.name, result);
      } catch (e) {
        log.error("Tool execution failed:", def.name, e);
        return { error: e instanceof Error ? e.message : String(e) };
      }
    },
  }));
}

async function checkGPUCompatibility(): Promise<string | null> {
  try {
    const adapter = await (navigator as NavigatorWithGPU).gpu?.requestAdapter();
    if (!adapter)
      return "WebGPU is not available on this device. The model requires a GPU with WebGPU support.";
    if (!adapter.features.has("shader-f16"))
      return "Your GPU does not support f16 shaders, which this model requires. It may fail to load.";
  } catch (e) {
    log.warn("WebGPU compatibility check failed:", e);
  }
  return null;
}

// Agent instance per tab
let currentAgent: Agent | null = null;
let currentTabId: number | null = null;
let currentSystemPrompt: string | null = null;
let webGpuReloadPausedUntil = 0;
const WEBGPU_RELOAD_PAUSE_MS = 120_000;

function getWebGpuReloadPauseRemainingMs(): number {
  return Math.max(0, webGpuReloadPausedUntil - Date.now());
}

function isWebGpuReloadPaused(): boolean {
  return getWebGpuReloadPauseRemainingMs() > 0;
}

function pauseWebGpuReloads(): void {
  webGpuReloadPausedUntil = Date.now() + WEBGPU_RELOAD_PAUSE_MS;
}

function resumeWebGpuReloads(): void {
  webGpuReloadPausedUntil = 0;
}

function webGpuReloadPausedMessage(): string {
  const seconds = Math.ceil(getWebGpuReloadPauseRemainingMs() / 1000);
  return `The browser GPU context was reset, so I paused automatic model reloads for ${seconds}s to avoid a loading loop. Close GPU-heavy tabs, then try again or switch models.`;
}

// Model loading is initiated by the background via model:load message
// (offscreen documents don't have access to chrome.storage)

chrome.runtime.onMessage.addListener(async (message: Message) => {
  switch (message.type) {
    case "model:load": {
      const modelId =
        message.modelId ?? modelHost.getCurrentModelId() ?? DEFAULT_MODEL_ID;
      if (isWebGpuReloadPaused()) {
        log.warn("Skipping model load during WebGPU reload pause");
        chrome.runtime.sendMessage({
          type: "model:status",
          status: "error",
          modelId,
          error: webGpuReloadPausedMessage(),
        } satisfies Message);
        break;
      }
      try {
        const warning = await checkGPUCompatibility();
        if (warning) {
          chrome.runtime.sendMessage({
            type: "gpu:warning",
            text: warning,
          } satisfies Message);
        }
        await modelHost.load(modelId);
      } catch (e) {
        log.error("Model load failed:", e);
      }
      break;
    }

    case "model:switch": {
      const { modelId } = message;
      log.info("Switching model to:", modelId);
      if (currentAgent) {
        currentAgent.clearHistory();
      }
      resumeWebGpuReloads();
      currentAgent = null;
      currentTabId = null;
      currentSystemPrompt = null;
      // Storage persistence is handled by the background service worker
      modelHost
        .load(modelId)
        .catch((e) => log.error("Model switch failed:", e));
      break;
    }

    case "webgpu:diagnose" as Message["type"]: {
      runWebGPUDiagnostic().then((ok) => {
        log.info("WebGPU diagnostic result:", ok);
      });
      break;
    }

    case "settings:update": {
      const { settings } = message;
      log.info("Settings updated:", settings);
      if (currentAgent) {
        currentAgent.updateOptions({
          thinking: settings.thinking,
          maxIterations: settings.maxIterations,
        });
      }
      break;
    }

    case "chat:stop": {
      log.info("Generation stopped by user");
      modelHost.abort();
      if (currentAgent) {
        currentAgent.abort();
      }
      break;
    }

    case "context:clear": {
      log.info("Context cleared");
      if (currentAgent) {
        currentAgent.clearHistory();
      }
      break;
    }

    case "agent:run": {
      if (!modelHost.isLoaded()) {
        const modelId = modelHost.getCurrentModelId() ?? DEFAULT_MODEL_ID;
        if (isWebGpuReloadPaused()) {
          chrome.runtime.sendMessage({
            type: "agent:response",
            tabId: message.tabId,
            text: webGpuReloadPausedMessage(),
          } satisfies Message);
          return;
        }
        try {
          await modelHost.load(modelId);
        } catch (e) {
          log.error("Model load before agent run failed:", e);
          chrome.runtime.sendMessage({
            type: "agent:response",
            tabId: message.tabId,
            text: `The model failed to load: ${e instanceof Error ? e.message : String(e)}`,
          } satisfies Message);
          return;
        }
      }

      const { tabId, userMessage, settings, pageContext } = message;
      log.info("Agent run, tab:", tabId, "message:", userMessage.slice(0, 80));

      const enableThinking = settings?.thinking ?? false;
      const maxIterations = enableThinking
        ? settings?.maxIterations ?? 5
        : Math.min(settings?.maxIterations ?? 2, 2);
      const systemPrompt = buildSystemPrompt(pageContext, !enableThinking);

      if (currentTabId !== tabId || !currentAgent || currentSystemPrompt !== systemPrompt) {
        log.info("Creating new agent for tab", tabId);
        currentAgent = new Agent({
          model: modelHost,
          tools: createTools(tabId),
          systemPrompt,
          maxIterations,
          thinking: enableThinking,
          logger: log,
          onThinkingChunk(text) {
            chrome.runtime.sendMessage({
              type: "agent:chunk",
              tabId,
              text: `[Thinking] ${text}`,
            } satisfies Message);
          },
          onToolCall(call) {
            log.info("Tool call:", call.name, JSON.stringify(call.arguments));
            chrome.runtime.sendMessage({
              type: "agent:chunk",
              tabId,
              text: `[Tool] ${call.name}(${JSON.stringify(call.arguments)})`,
            } satisfies Message);
          },
          onChunk(text) {
            chrome.runtime.sendMessage({
              type: "agent:chunk",
              tabId,
              text,
            } satisfies Message);
          },
        });
        currentTabId = tabId;
        currentSystemPrompt = systemPrompt;
      }
      currentAgent.updateOptions({
        thinking: enableThinking,
        maxIterations,
      });

      currentAgent
        .run(userMessage)
        .then((result) => {
          resumeWebGpuReloads();
          log.info(
            "Agent done. Iterations:",
            result.iterations,
            "Tool calls:",
            result.toolCallCount,
          );
          log.debug("Response:", result.response.slice(0, 200));
          chrome.runtime.sendMessage({
            type: "agent:response",
            tabId,
            text: result.response,
          } satisfies Message);
        })
        .catch((err) => {
          log.error("Agent error:", err);
          if (
            err instanceof WebGPURuntimeError ||
            isRecoverableWebGPUError(err)
          ) {
            pauseWebGpuReloads();
            currentAgent = null;
            currentTabId = null;
            currentSystemPrompt = null;
            chrome.runtime.sendMessage({
              type: "agent:response",
              tabId,
              text: webGpuReloadPausedMessage(),
            } satisfies Message);
            return;
          }
          const message = err instanceof Error ? err.message : String(err);
          chrome.runtime.sendMessage({
            type: "agent:response",
            tabId,
            text: `Something went wrong: ${message}`,
          } satisfies Message);
        });

      break;
    }

    case "tool:result": {
      log.debug("Tool result received:", message.requestId);
      const entry = pendingToolResults.get(message.requestId);
      if (entry) {
        clearTimeout(entry.timeoutId);
        entry.resolve(message.result);
        pendingToolResults.delete(message.requestId);
      }
      break;
    }
  }
});

log.info("Offscreen document ready");
