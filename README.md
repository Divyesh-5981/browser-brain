# Browser Brain

A fully private AI assistant that lives inside your browser. Browser Brain runs Google's **Gemma 4** model entirely on-device via WebGPU. No API keys, no cloud, no data ever leaves your machine.

It can read pages, click buttons, fill forms, run JavaScript, and answer questions about any site you visit.

<img width="1536" height="1024" alt="image" src="https://github.com/user-attachments/assets/f6d5c7fa-3c06-4653-80dd-5023ce398c68" />

## Why Browser Brain?

Most browser AI tools send your data to remote servers. Browser Brain takes a different approach: the model runs locally in an offscreen document using WebGPU acceleration. Your browsing context, page content, and conversations stay on your device.

- **Zero network dependency** for inference. Works offline after the initial model download.
- **Full page interaction** through 7 built-in tools: read content, take screenshots, click elements, type text, scroll, find interactive elements, and execute JavaScript.
- **Agentic reasoning** with configurable tool-use loops, powered by the `@kessler/gemma-agent` framework.
- **Two model options**: Gemma 4 E2B (~500 MB) for speed, Gemma 4 E4B (~1.5 GB) for capability. Both use q4f16 quantization with 128K context.

## Architecture

```
Content Script (per tab)        Service Worker            Offscreen Document
+-----------------------+    +--------------------+    +---------------------+
| Chat UI (Shadow DOM)  |    | Message Router     |    | Gemma 4 Model       |
| DOM Tools             |<-->| Screenshot Capture |<-->| WebGPU Inference     |
| Page Snapshot         |    | JS Execution       |    | Agent Loop           |
| Launcher Icon         |    | Model Management   |    | Token Streaming      |
+-----------------------+    +--------------------+    +---------------------+
```

The extension uses Chrome's three-context architecture with message passing between each layer:

- **Content Script** injects a Shadow DOM chat overlay and launcher icon into every page. It captures page snapshots, executes DOM-level tools (read content, click, type, scroll, find elements), and renders streamed responses with Markdown support.
- **Service Worker** acts as the central message router. It also handles privileged operations that require the `chrome.tabs` or `chrome.scripting` APIs: taking screenshots and executing arbitrary JavaScript in the page context.
- **Offscreen Document** hosts the Gemma 4 model via `@huggingface/transformers` and ONNX Runtime Web with WebGPU. It runs the full agent loop, manages tool call/result cycles, and streams tokens back through the service worker to the content script.

## Tools

| Tool                 | Description                                       | Execution Context |
| -------------------- | ------------------------------------------------- | ----------------- |
| `read_page_content`  | Read text or HTML from the page or a CSS selector | Content Script    |
| `find_page_elements` | List visible interactive elements with selectors  | Content Script    |
| `click_element`      | Click an element by selector, text, or label      | Content Script    |
| `type_text`          | Type into an input, textarea, or contenteditable  | Content Script    |
| `scroll_page`        | Scroll the page up or down                        | Content Script    |
| `take_screenshot`    | Capture the visible page as PNG                   | Service Worker    |
| `run_javascript`     | Execute JavaScript with full DOM access           | Service Worker    |

## Project Structure

```
browser-brain/
├── entrypoints/                # WXT entry points (thin wiring)
│   ├── background.ts           #   Service worker bootstrap
│   ├── content.ts              #   Content script orchestration
│   └── offscreen/              #   Offscreen document entry
│       ├── index.html
│       └── main.ts
├── background/                 # Service worker logic
│   ├── message-router.ts       #   Routes messages between all contexts
│   └── offscreen-manager.ts    #   Offscreen document lifecycle
├── content/                    # Content script modules
│   ├── browser-brain-icon.ts   #   Launcher icon with progress ring
│   ├── chat-overlay.ts         #   Full chat UI in Shadow DOM
│   └── tool-executors.ts       #   DOM tool implementations
├── offscreen/                  # Offscreen document modules
│   └── model-host.ts           #   Gemma model loading, inference, streaming
├── shared/                     # Cross-context shared code
│   ├── logger.ts               #   Conditional logging (dev/prod)
│   ├── messages.ts             #   Typed message definitions (20+ types)
│   ├── models.ts               #   Model configs and storage keys
│   └── tool-definitions.ts     #   Tool schemas for the agent
├── public/
│   ├── icon/                   #   Extension icons (16px to 128px)
│   └── ort/                    #   ONNX Runtime WASM binaries
├── wxt.config.ts               # Build config, manifest, CSP
├── tsconfig.json
└── package.json
```

## Tech Stack

| Layer               | Technology                                                                                                                                                  |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Extension Framework | [WXT](https://wxt.dev) (Vite-based)                                                                                                                         |
| ML Inference        | [@huggingface/transformers](https://github.com/huggingface/transformers.js) + [ONNX Runtime Web](https://onnxruntime.ai)                                    |
| Agent Framework     | [@kessler/gemma-agent](https://www.npmjs.com/package/@kessler/gemma-agent)                                                                                  |
| Models              | [Gemma 4 E2B](https://huggingface.co/onnx-community/gemma-4-E2B-it-ONNX) / [Gemma 4 E4B](https://huggingface.co/onnx-community/gemma-4-E4B-it-ONNX) (q4f16) |
| Markdown            | [marked](https://github.com/markedjs/marked)                                                                                                                |
| Typography          | [Geist Sans](https://vercel.com/font)                                                                                                                       |

## Requirements

- Chrome 113+ with WebGPU enabled (most recent Chrome versions have it on by default)
- A GPU that supports f16 shaders
- ~500 MB disk for the E2B model, ~1.5 GB for E4B (downloaded once, cached by the browser)

## Getting Started

```bash
# Install dependencies
pnpm install

# Development build (source maps, verbose logging)
pnpm build

# Production build (minified, errors-only logging)
pnpm build:prod
```

Then load the extension:

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** and select the `.output/chrome-mv3-dev/` directory (or `.output/chrome-mv3/` for production)

## Usage

1. Navigate to any page.
2. Click the **Browser Brain** icon in the bottom-right corner.
3. Wait for the model to load (progress is shown on the icon and in the chat header). First load downloads the model weights; subsequent loads use the browser cache.
4. Ask questions about the page or request actions like "click the Login button" or "summarize this article."

## Settings

Open the gear icon in the chat header:

| Setting                  | Description                                                                                                                           |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| **Model**                | Switch between Gemma 4 E2B (faster) and E4B (more capable). Persisted across sessions.                                                |
| **Fast mode**            | On by default. Limits tool iterations and snapshot size for lower latency. Turn off for deeper reasoning with native thinking blocks. |
| **Max tool iterations**  | Cap on how many tool-call rounds the agent can perform per request (1 to 50).                                                         |
| **Clear context**        | Reset conversation history for the current tab.                                                                                       |
| **Disable on this site** | Turn off Browser Brain per hostname. Persisted in storage.                                                                            |

## Debugging

All logs are prefixed with `[Browser Brain]`. Development builds log at all levels; production builds only log errors.

| Context            | How to inspect                                                          |
| ------------------ | ----------------------------------------------------------------------- |
| Service Worker     | `chrome://extensions` > Browser Brain > "Inspect views: service worker" |
| Offscreen Document | `chrome://extensions` > Browser Brain > "Inspect views: offscreen.html" |
| Content Script     | DevTools on any page > Console                                          |

The offscreen document logs are the most useful. They show model loading progress, prompt construction, token counts, raw model output, and tool execution details.

## License

Apache-2.0
