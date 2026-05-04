import { marked } from 'marked'
import { MODELS, DEFAULT_MODEL_ID, type ModelId } from '@/shared/models'
import geistRegularUrl from '@fontsource/geist-sans/files/geist-sans-latin-400-normal.woff2?url'
import geistMediumUrl from '@fontsource/geist-sans/files/geist-sans-latin-500-normal.woff2?url'
import geistSemiBoldUrl from '@fontsource/geist-sans/files/geist-sans-latin-600-normal.woff2?url'
import geistBoldUrl from '@fontsource/geist-sans/files/geist-sans-latin-700-normal.woff2?url'

marked.setOptions({ breaks: true })

export interface ChatSettings {
  thinking: boolean
  maxIterations: number
}

const DEFAULT_SETTINGS: ChatSettings = {
  thinking: false,
  maxIterations: 5,
}

const tablerIcon = (paths: string): string => `<svg class="bb-icon" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path stroke="none" d="M0 0h24v24H0z" fill="none"/>${paths}</svg>`

const ICON_SETTINGS = tablerIcon('<path d="M10.325 4.317c.426 -1.756 2.924 -1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543 -.94 3.31 .826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756 .426 1.756 2.924 0 3.35a1.724 1.724 0 0 0 -1.066 2.573c.94 1.543 -.826 3.31 -2.37 2.37a1.724 1.724 0 0 0 -2.572 1.065c-.426 1.756 -2.924 1.756 -3.35 0a1.724 1.724 0 0 0 -2.573 -1.066c-1.543 .94 -3.31 -.826 -2.37 -2.37a1.724 1.724 0 0 0 -1.065 -2.572c-1.756 -.426 -1.756 -2.924 0 -3.35a1.724 1.724 0 0 0 1.066 -2.573c-.94 -1.543 .826 -3.31 2.37 -2.37c1 .608 2.296 .07 2.572 -1.065z"/><path d="M9 12a3 3 0 1 0 6 0a3 3 0 0 0 -6 0"/>')
const ICON_MINIMIZE = tablerIcon('<path d="M5 12l14 0"/>')
const ICON_SEND = tablerIcon('<path d="M10 14l11 -11"/><path d="M21 3l-6.5 18a.55 .55 0 0 1 -1 0l-3.5 -7l-7 -3.5a.55 .55 0 0 1 0 -1z"/>')
const ICON_STOP = tablerIcon('<path d="M5 5m0 2a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2z"/>')
const ICON_SPARKLES = tablerIcon('<path d="M16 18a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2zm-9 -12a3 3 0 0 1 3 3a3 3 0 0 1 3 -3a3 3 0 0 1 -3 -3a3 3 0 0 1 -3 3zm-3 11a3 3 0 0 1 3 3a3 3 0 0 1 3 -3a3 3 0 0 1 -3 -3a3 3 0 0 1 -3 3z"/>')
const ICON_CPU = tablerIcon('<path d="M5 5m0 1a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v12a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1z"/><path d="M9 9h6v6h-6z"/><path d="M3 10h2"/><path d="M3 14h2"/><path d="M10 3v2"/><path d="M14 3v2"/><path d="M21 10h-2"/><path d="M21 14h-2"/><path d="M14 21v-2"/><path d="M10 21v-2"/>')
const ICON_REFRESH = tablerIcon('<path d="M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4"/><path d="M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4"/>')
const ICON_TRASH = tablerIcon('<path d="M4 7h16"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12"/><path d="M9 7v-3h6v3"/>')

const BROWSER_BRAIN_MARK = `<svg class="brand-mark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" aria-hidden="true">
  <defs>
    <linearGradient id="bb-mark-stroke" x1="10" y1="9" x2="38" y2="39" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#7dd3fc"/>
      <stop offset="45%" stop-color="#a78bfa"/>
      <stop offset="100%" stop-color="#c084fc"/>
    </linearGradient>
  </defs>
  <rect x="6" y="6" width="36" height="36" rx="9" fill="#090d18"/>
  <rect x="14" y="13" width="20" height="22" rx="5" fill="none" stroke="url(#bb-mark-stroke)" stroke-width="2.3"/>
  <path d="M10.5 18H14M10.5 24H14M10.5 30H14M34 18h3.5M34 24h3.5M34 30h3.5M19 9.5V13M24 9.5V13M29 9.5V13M19 35v3.5M24 35v3.5M29 35v3.5" stroke="url(#bb-mark-stroke)" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M26 15.5L17.8 27H23l-1.2 6.2L30.3 21.7H25z" fill="white" opacity="0.94"/>
  <circle cx="31" cy="17" r="2" fill="#7dd3fc"/>
  <circle cx="17" cy="31" r="2" fill="#c084fc"/>
</svg>`

const STYLES = `
  @font-face {
    font-family: 'Geist Sans';
    font-style: normal;
    font-weight: 400;
    font-display: swap;
    src: url('${geistRegularUrl}') format('woff2');
  }
  @font-face {
    font-family: 'Geist Sans';
    font-style: normal;
    font-weight: 500;
    font-display: swap;
    src: url('${geistMediumUrl}') format('woff2');
  }
  @font-face {
    font-family: 'Geist Sans';
    font-style: normal;
    font-weight: 600;
    font-display: swap;
    src: url('${geistSemiBoldUrl}') format('woff2');
  }
  @font-face {
    font-family: 'Geist Sans';
    font-style: normal;
    font-weight: 700;
    font-display: swap;
    src: url('${geistBoldUrl}') format('woff2');
  }

  :host {
    all: initial;
    --bb-bg: #070a12;
    --bb-panel: rgba(8, 12, 22, 0.94);
    --bb-panel-soft: rgba(14, 20, 34, 0.82);
    --bb-surface: rgba(18, 26, 42, 0.78);
    --bb-surface-strong: rgba(30, 41, 59, 0.88);
    --bb-border: rgba(226, 232, 240, 0.1);
    --bb-border-strong: rgba(167, 139, 250, 0.28);
    --bb-text: #f8fafc;
    --bb-muted: #a6adbb;
    --bb-subtle: #6f7787;
    --bb-cyan: #7dd3fc;
    --bb-violet: #a78bfa;
    --bb-fuchsia: #c084fc;
    --bb-danger: #fb7185;
    --bb-success: #86efac;
    --bb-radius-lg: 16px;
    --bb-radius-md: 10px;
    --bb-radius-sm: 8px;
    font-family: 'Geist Sans', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    font-feature-settings: 'cv02', 'cv03', 'cv04', 'cv11';
  }

  * { box-sizing: border-box; }

  .bb-icon {
    display: block;
    flex: 0 0 auto;
  }

  .chat-container {
    position: fixed;
    bottom: 76px;
    right: 20px;
    width: min(376px, calc(100vw - 40px));
    height: min(504px, calc(100vh - 112px));
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.035), transparent 28%),
      linear-gradient(180deg, rgba(8, 12, 22, 0.97), rgba(6, 10, 19, 0.97));
    border: 1px solid var(--bb-border);
    border-radius: var(--bb-radius-lg);
    z-index: 2147483647;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    box-shadow: 0 24px 72px rgba(0, 0, 0, 0.42), 0 0 0 1px rgba(255, 255, 255, 0.04);
    color: var(--bb-text);
    font-size: 13px;
    line-height: 1.45;
    letter-spacing: -0.012em;
    backdrop-filter: blur(20px) saturate(145%);
  }

  /* Header */
  .chat-header {
    padding: 10px 12px;
    background: rgba(8, 12, 22, 0.72);
    border-bottom: 1px solid var(--bb-border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }
  .chat-header-title {
    display: flex; align-items: center; gap: 8px; min-width: 0;
    color: var(--bb-text); user-select: none;
    letter-spacing: -0.02em;
  }
  .brand-mark {
    width: 30px;
    height: 30px;
    border-radius: 8px;
    box-shadow: 0 10px 24px rgba(15, 23, 42, 0.3);
  }
  .brand-copy {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }
  .brand-copy strong {
    font-size: 13px;
    font-weight: 600;
    color: var(--bb-text);
  }
  .brand-copy span {
    font-size: 10px;
    font-weight: 500;
    color: var(--bb-subtle);
  }
  .chat-status {
    max-width: 96px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    font-size: 10px; font-weight: 500; color: var(--bb-subtle); user-select: none;
  }
  .chat-header-right { display: flex; align-items: center; gap: 6px; min-width: 0; }
  .chat-header-btn {
    width: 28px; height: 28px; background: transparent;
    border: 1px solid transparent; border-radius: 7px; color: var(--bb-muted); cursor: pointer;
    padding: 0; line-height: 1; display: flex; align-items: center; justify-content: center;
    transition: color 0.18s ease, border-color 0.18s ease, background 0.18s ease;
  }
  .chat-header-btn:hover { color: var(--bb-text); border-color: var(--bb-border); background: rgba(255, 255, 255, 0.045); }

  /* Status bar */
  .chat-statusbar {
    padding: 8px 12px;
    background: rgba(255, 255, 255, 0.018);
    border-bottom: 1px solid var(--bb-border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 10px;
    color: var(--bb-subtle);
    user-select: none;
  }
  .statusbar-tags { display: flex; gap: 5px; flex-wrap: wrap; min-width: 0; }
  .statusbar-tag {
    display: flex; align-items: center; gap: 4px;
    padding: 3px 6px;
    border: 1px solid var(--bb-border);
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.025);
    font-weight: 500;
  }
  .statusbar-tag .bb-icon { width: 13px; height: 13px; }
  .statusbar-tag.active { color: #dbe4ff; border-color: rgba(167, 139, 250, 0.18); }
  .statusbar-tag.inactive { color: var(--bb-subtle); }
  .statusbar-clear {
    display: flex; align-items: center; gap: 4px;
    background: none; border: none; color: var(--bb-subtle); cursor: pointer;
    font-size: 11px; font-weight: 500; padding: 0; transition: color 0.18s ease; white-space: nowrap;
  }
  .statusbar-clear .bb-icon { width: 13px; height: 13px; }
  .statusbar-clear:hover { color: var(--bb-danger); }

  /* Settings panel */
  .settings-panel {
    padding: 10px 12px;
    background: rgba(255, 255, 255, 0.018);
    border-bottom: 1px solid var(--bb-border);
    display: none;
    flex-direction: column;
    gap: 8px;
  }
  .settings-panel.open { display: flex; }
  .setting-row {
    display: flex; align-items: center; justify-content: space-between;
    gap: 8px;
    padding: 8px;
    border: 1px solid var(--bb-border);
    border-radius: 9px;
    background: rgba(255, 255, 255, 0.022);
  }
  .setting-label { font-size: 11px; font-weight: 600; color: #d7dce6; }
  .setting-toggle {
    position: relative; width: 38px; height: 22px; cursor: pointer;
  }
  .setting-toggle input { opacity: 0; width: 0; height: 0; }
  .setting-toggle .slider {
    position: absolute; inset: 0; background: rgba(51, 65, 85, 0.7); border-radius: 999px; transition: background 0.2s ease;
  }
  .setting-toggle .slider::before {
    content: ''; position: absolute; width: 16px; height: 16px; left: 3px; bottom: 3px;
    background: #cbd5e1; border-radius: 50%; transition: transform 0.2s ease, background 0.2s ease;
  }
  .setting-toggle input:checked + .slider { background: linear-gradient(135deg, rgba(125, 211, 252, 0.78), rgba(167, 139, 250, 0.78)); }
  .setting-toggle input:checked + .slider::before { transform: translateX(16px); background: white; }
  .setting-number {
    width: 56px; background: rgba(5, 8, 15, 0.52); border: 1px solid var(--bb-border);
    border-radius: 7px; padding: 5px 7px; color: var(--bb-text); font-size: 11px; text-align: center; outline: none;
  }
  .setting-number:focus { border-color: var(--bb-border-strong); box-shadow: 0 0 0 3px rgba(167, 139, 250, 0.1); }
  .setting-select {
    max-width: 220px; background: rgba(5, 8, 15, 0.52); border: 1px solid var(--bb-border);
    border-radius: 7px; padding: 5px 7px; color: var(--bb-text); font-size: 11px; outline: none; cursor: pointer;
  }
  .setting-select:focus { border-color: var(--bb-border-strong); box-shadow: 0 0 0 3px rgba(167, 139, 250, 0.1); }
  .setting-select:disabled { opacity: 0.4; cursor: not-allowed; }
  .setting-disable {
    background: rgba(244, 63, 94, 0.08); border: 1px solid rgba(244, 63, 94, 0.2);
    border-radius: 8px; padding: 7px 10px; color: var(--bb-danger); cursor: pointer;
    font-size: 11px; font-weight: 600; width: 100%; transition: background 0.2s ease, border-color 0.2s ease;
  }
  .setting-disable:hover { background: rgba(244, 63, 94, 0.16); border-color: rgba(244, 63, 94, 0.34); }

  /* Messages */
  .chat-messages {
    flex: 1; overflow-y: auto; padding: 14px 12px;
    display: flex; flex-direction: column; gap: 9px;
    scrollbar-width: thin;
    scrollbar-color: rgba(167, 139, 250, 0.24) transparent;
  }
  .chat-messages::-webkit-scrollbar { width: 8px; }
  .chat-messages::-webkit-scrollbar-thumb { background: rgba(167, 139, 250, 0.2); border-radius: 999px; }
  .conversation-empty {
    min-height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    text-align: center;
    color: var(--bb-muted);
    padding: 18px;
  }
  .empty-orb {
    width: 40px;
    height: 40px;
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #e9d5ff;
    background: linear-gradient(135deg, rgba(125, 211, 252, 0.12), rgba(192, 132, 252, 0.14));
    border: 1px solid var(--bb-border);
  }
  .conversation-empty strong {
    display: block;
    color: var(--bb-text);
    font-size: 13px;
    font-weight: 600;
    margin-bottom: 4px;
  }
  .conversation-empty span {
    display: block;
    max-width: 260px;
    font-size: 12px;
    line-height: 1.55;
  }
  .message {
    padding: 8px 10px; border-radius: 9px; max-width: 90%;
    word-wrap: break-word; line-height: 1.48;
    border: 1px solid transparent;
  }
  .message-user {
    white-space: pre-wrap; align-self: flex-end;
    background: linear-gradient(180deg, #f8fafc, #e2e8f0);
    border-color: rgba(255, 255, 255, 0.2);
    color: #080c16;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.12);
  }
  .message-agent {
    white-space: normal; align-self: flex-start;
    background: rgba(255, 255, 255, 0.035); border-color: var(--bb-border);
  }
  .message-agent p { margin: 0 0 8px 0; }
  .message-agent p:last-child { margin-bottom: 0; }
  .message-agent code {
    background: rgba(167, 139, 250, 0.13); padding: 2px 6px; border-radius: 4px;
    font-size: 12px; font-family: 'SF Mono', Menlo, Consolas, monospace;
  }
  .message-agent pre {
    background: rgba(2, 6, 23, 0.58); padding: 8px 10px; border-radius: 8px;
    overflow-x: auto; margin: 8px 0; border: 1px solid rgba(148, 163, 184, 0.12);
  }
  .message-agent pre code { background: none; padding: 0; }
  .message-agent ul, .message-agent ol { margin: 4px 0; padding-left: 20px; }
  .message-agent li { margin: 2px 0; }
  .message-agent strong { color: #ddd6fe; }
  .message-agent a { color: var(--bb-cyan); }
  .message-agent h1, .message-agent h2, .message-agent h3 {
    font-size: 13px; font-weight: 600; color: #ddd6fe; margin: 7px 0 3px 0;
  }
  .message-stopped {
    align-self: flex-start; background: rgba(244, 63, 94, 0.1);
    border: 1px solid rgba(244, 63, 94, 0.22); font-size: 11px; color: var(--bb-danger);
  }
  .message-tool {
    align-self: flex-start; background: rgba(16, 185, 129, 0.1);
    border: 1px solid rgba(16, 185, 129, 0.18); font-size: 11px; color: var(--bb-success); font-family: 'SF Mono', Menlo, Consolas, monospace;
    opacity: 0.52; transition: opacity 0.2s ease;
  }
  .message-tool:hover { opacity: 1; }
  .message-thinking {
    align-self: flex-start; background: rgba(167, 139, 250, 0.08);
    border: 1px solid rgba(167, 139, 250, 0.14); font-size: 11px; color: #ddd6fe; font-style: italic;
    cursor: pointer;
    opacity: 0.58; transition: opacity 0.2s ease;
  }
  .message-thinking:hover { opacity: 1; }
  .message-thinking.pinned { opacity: 1; }
  .thinking-header {
    font-weight: 600; margin-bottom: 4px; user-select: none;
  }
  .thinking-body {
    position: relative; overflow: hidden; transition: max-height 0.3s ease;
  }
  .thinking-body.collapsed {
    max-height: 3.6em;
    -webkit-mask-image: linear-gradient(to bottom, black 40%, transparent 100%);
    mask-image: linear-gradient(to bottom, black 40%, transparent 100%);
  }
  .thinking-body.expanded {
    max-height: none;
    -webkit-mask-image: none;
    mask-image: none;
  }
  .message-thinking .thinking-content { white-space: normal; }
  .message-thinking .thinking-content p { margin: 0 0 8px 0; }
  .message-thinking .thinking-content p:last-child { margin-bottom: 0; }
  .message-thinking .thinking-content code {
    background: rgba(167, 139, 250, 0.14); padding: 2px 6px; border-radius: 4px;
    font-size: 12px; font-family: 'SF Mono', Menlo, Consolas, monospace;
  }
  .message-thinking .thinking-content pre {
    background: rgba(2, 6, 23, 0.58); padding: 8px 10px; border-radius: 8px;
    overflow-x: auto; margin: 6px 0;
  }
  .message-thinking .thinking-content pre code { background: none; padding: 0; }
  .message-thinking .thinking-content ul, .message-thinking .thinking-content ol { margin: 4px 0; padding-left: 20px; }
  .message-thinking .thinking-content li { margin: 2px 0; }
  .message-thinking .thinking-content strong { color: #67e8f9; }
  .message-thinking .thinking-content a { color: #67e8f9; }

  /* Typing indicator */
  .typing-indicator {
    align-self: flex-start; padding: 9px 12px;
    background: rgba(255, 255, 255, 0.035); border: 1px solid var(--bb-border);
    border-radius: 10px; display: flex; gap: 5px; align-items: center;
  }
  .typing-dot {
    width: 6px; height: 6px; border-radius: 50%; background: var(--bb-violet);
    animation: typing-bounce 1.4s infinite ease-in-out both;
  }
  .typing-dot:nth-child(1) { animation-delay: 0s; }
  .typing-dot:nth-child(2) { animation-delay: 0.2s; }
  .typing-dot:nth-child(3) { animation-delay: 0.4s; }
  @keyframes typing-bounce {
    0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
    40% { transform: scale(1); opacity: 1; }
  }

  /* Input */
  .chat-input-area {
    padding: 10px; border-top: 1px solid var(--bb-border);
    display: flex; gap: 8px;
    background: rgba(8, 12, 22, 0.78);
  }
  .chat-input {
    flex: 1; min-height: 20px; background: rgba(255, 255, 255, 0.035); border: 1px solid var(--bb-border);
    border-radius: 9px; padding: 9px 10px; color: var(--bb-text); font-size: 13px;
    outline: none; font-family: inherit; resize: none; transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
  }
  .chat-input:focus { border-color: var(--bb-border-strong); box-shadow: 0 0 0 4px rgba(167, 139, 250, 0.09); background: rgba(255, 255, 255, 0.052); }
  .chat-input::placeholder { color: var(--bb-subtle); }
  .chat-send, .chat-stop {
    background: linear-gradient(135deg, #f8fafc, #dbe4ff); border: none; border-radius: 9px;
    width: 38px; height: 38px; color: white; cursor: pointer; transition: transform 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease;
    display: flex; align-items: center; justify-content: center; flex-shrink: 0;
    color: #080c16;
    box-shadow: 0 10px 24px rgba(0, 0, 0, 0.18);
  }
  .chat-send:hover, .chat-stop:hover { transform: translateY(-1px); box-shadow: 0 14px 30px rgba(0, 0, 0, 0.22); }
  .chat-send:disabled { opacity: 0.4; cursor: not-allowed; }
  .chat-stop { background: linear-gradient(135deg, #fb7185, #e11d48); color: white; }
  .chat-stop:hover { box-shadow: 0 14px 30px rgba(244, 63, 94, 0.24); }
  .chat-send svg, .chat-stop svg { width: 18px; height: 18px; }

  @media (max-width: 480px) {
    .chat-container {
      right: 12px;
      bottom: 68px;
      width: calc(100vw - 24px);
      height: min(520px, calc(100vh - 92px));
      border-radius: 14px;
    }
  }
`

export interface ChatOverlayCallbacks {
  onSend: (text: string) => void
  onStop: () => void
  onSettingsChange: (settings: ChatSettings) => void
  onClearContext: () => void
  onDisableSite: () => void
  onModelSwitch: (modelId: ModelId) => void
}

export class ChatOverlay {
  private host: HTMLElement
  private shadow: ShadowRoot
  private container: HTMLElement
  private messagesEl: HTMLElement
  private inputEl: HTMLTextAreaElement
  private sendBtn: HTMLButtonElement
  private stopBtn: HTMLButtonElement
  private statusEl: HTMLElement
  private settingsPanel: HTMLElement
  private thinkingTag: HTMLElement
  private iterationsTag: HTMLElement
  private modelTag: HTMLElement
  private modelSelect: HTMLSelectElement
  private typingEl: HTMLElement | null = null
  private streamEl: HTMLElement | null = null
  private streamText = ''
  private thinkingStreamEl: HTMLElement | null = null
  private thinkingStreamText = ''
  private visible = false
  settings: ChatSettings = { ...DEFAULT_SETTINGS }

  constructor(callbacks: ChatOverlayCallbacks) {
    this.host = document.createElement('div')
    this.host.id = 'browser-brain-chat'
    this.shadow = this.host.attachShadow({ mode: 'closed' })

    const style = document.createElement('style')
    style.textContent = STYLES
    this.shadow.appendChild(style)

    this.container = document.createElement('div')
    this.container.className = 'chat-container'
    this.container.style.display = 'none'

    // Header
    const header = document.createElement('div')
    header.className = 'chat-header'
    const title = document.createElement('span')
    title.className = 'chat-header-title'
    title.innerHTML = `${BROWSER_BRAIN_MARK}<span class="brand-copy"><strong>Browser Brain</strong><span>Local page agent</span></span>`
    this.statusEl = document.createElement('span')
    this.statusEl.className = 'chat-status'
    this.statusEl.textContent = 'Initializing...'

    const gearBtn = document.createElement('button')
    gearBtn.className = 'chat-header-btn'
    gearBtn.innerHTML = ICON_SETTINGS // gear
    gearBtn.title = 'Settings'
    gearBtn.addEventListener('click', () => {
      this.settingsPanel.classList.toggle('open')
    })

    const minimizeBtn = document.createElement('button')
    minimizeBtn.className = 'chat-header-btn'
    minimizeBtn.innerHTML = ICON_MINIMIZE
    minimizeBtn.title = 'Minimize'
    minimizeBtn.addEventListener('click', () => this.toggle())

    const headerRight = document.createElement('div')
    headerRight.className = 'chat-header-right'
    headerRight.appendChild(this.statusEl)
    headerRight.appendChild(gearBtn)
    headerRight.appendChild(minimizeBtn)
    header.appendChild(title)
    header.appendChild(headerRight)

    // Settings panel
    this.settingsPanel = document.createElement('div')
    this.settingsPanel.className = 'settings-panel'

    const modelOptions = Object.values(MODELS).map(m =>
      `<option value="${m.id}">${m.label} (${m.downloadSize})</option>`
    ).join('')

    this.settingsPanel.innerHTML = `
      <div class="setting-row">
        <span class="setting-label">Model</span>
        <select class="setting-select" data-setting="modelId">${modelOptions}</select>
      </div>
      <div class="setting-row">
        <span class="setting-label">Fast mode</span>
        <label class="setting-toggle">
          <input type="checkbox" data-setting="fastMode" ${this.settings.thinking ? '' : 'checked'}>
          <span class="slider"></span>
        </label>
      </div>
      <div class="setting-row">
        <span class="setting-label">Max tool iterations</span>
        <input type="number" class="setting-number" data-setting="maxIterations" value="${this.settings.maxIterations}" min="1" max="50">
      </div>
    `
    this.modelSelect = this.settingsPanel.querySelector('[data-setting="modelId"]') as HTMLSelectElement
    const disableBtn = document.createElement('button')
    disableBtn.className = 'setting-disable'
    disableBtn.textContent = 'Disable on this site'
    disableBtn.addEventListener('click', () => callbacks.onDisableSite())
    this.settingsPanel.appendChild(disableBtn)

    this.settingsPanel.addEventListener('change', (e) => {
      const target = e.target as HTMLInputElement
      const key = target.dataset.setting
      if (key === 'modelId') {
        const newModelId = target.value as ModelId
        callbacks.onModelSwitch(newModelId)
        return
      }
      if (key === 'fastMode') {
        this.settings.thinking = !target.checked
      } else if (key === 'maxIterations') {
        this.settings.maxIterations = parseInt(target.value, 10) || 10
      }
      this.updateStatusBar()
      callbacks.onSettingsChange(this.settings)
    })

    // Status bar
    const statusBar = document.createElement('div')
    statusBar.className = 'chat-statusbar'
    const tags = document.createElement('div')
    tags.className = 'statusbar-tags'
    this.modelTag = document.createElement('span')
    this.modelTag.className = 'statusbar-tag active'
    this.modelTag.innerHTML = `${ICON_CPU}<span>${MODELS[DEFAULT_MODEL_ID].label}</span>`
    this.thinkingTag = document.createElement('span')
    this.thinkingTag.className = `statusbar-tag ${this.settings.thinking ? 'inactive' : 'active'}`
    this.thinkingTag.innerHTML = `${ICON_SPARKLES}<span>${this.settings.thinking ? 'Deep thinking' : 'Fast mode'}</span>`
    this.iterationsTag = document.createElement('span')
    this.iterationsTag.className = 'statusbar-tag active'
    this.iterationsTag.innerHTML = `${ICON_REFRESH}<span>${this.settings.maxIterations} iters</span>`
    tags.appendChild(this.modelTag)
    tags.appendChild(this.thinkingTag)
    tags.appendChild(this.iterationsTag)
    const clearBtn = document.createElement('button')
    clearBtn.className = 'statusbar-clear'
    clearBtn.innerHTML = `${ICON_TRASH}<span>Clear</span>`
    clearBtn.addEventListener('click', () => {
      this.clearMessages()
      callbacks.onClearContext()
      this.addMessage('Context cleared.', 'agent')
    })
    statusBar.appendChild(tags)
    statusBar.appendChild(clearBtn)

    // Messages
    this.messagesEl = document.createElement('div')
    this.messagesEl.className = 'chat-messages'
    this.showEmptyState()

    // Input area
    const inputArea = document.createElement('div')
    inputArea.className = 'chat-input-area'
    this.inputEl = document.createElement('textarea')
    this.inputEl.className = 'chat-input'
    this.inputEl.placeholder = 'Ask about this page...'
    this.inputEl.rows = 1
    this.sendBtn = document.createElement('button')
    this.sendBtn.className = 'chat-send'
    this.sendBtn.innerHTML = ICON_SEND

    this.stopBtn = document.createElement('button')
    this.stopBtn.className = 'chat-stop'
    this.stopBtn.style.display = 'none'
    this.stopBtn.innerHTML = ICON_STOP

    inputArea.appendChild(this.inputEl)
    inputArea.appendChild(this.sendBtn)
    inputArea.appendChild(this.stopBtn)

    this.container.appendChild(header)
    this.container.appendChild(this.settingsPanel)
    this.container.appendChild(statusBar)
    this.container.appendChild(this.messagesEl)
    this.container.appendChild(inputArea)
    this.shadow.appendChild(this.container)

    this.sendBtn.addEventListener('click', () => this.handleSend(callbacks.onSend))
    this.stopBtn.addEventListener('click', () => callbacks.onStop())

    for (const event of ['keydown', 'keyup', 'keypress'] as const) {
      this.inputEl.addEventListener(event, (e) => e.stopPropagation())
    }

    this.inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        this.handleSend(callbacks.onSend)
      }
    })
  }

  private updateStatusBar(): void {
    this.thinkingTag.className = `statusbar-tag ${this.settings.thinking ? 'inactive' : 'active'}`
    this.thinkingTag.innerHTML = `${ICON_SPARKLES}<span>${this.settings.thinking ? 'Deep thinking' : 'Fast mode'}</span>`
    this.iterationsTag.innerHTML = `${ICON_REFRESH}<span>${this.settings.maxIterations} iters</span>`
  }

  private showEmptyState(): void {
    if (this.messagesEl.querySelector('.conversation-empty')) return
    const empty = document.createElement('div')
    empty.className = 'conversation-empty'
    empty.innerHTML = `
      <div class="empty-orb">${ICON_SPARKLES}</div>
      <div>
        <strong>Ask anything about this page</strong>
        <span>Browser Brain reads the active tab, reasons locally, and can use page tools when you ask.</span>
      </div>
    `
    this.messagesEl.appendChild(empty)
  }

  private removeEmptyState(): void {
    this.messagesEl.querySelector('.conversation-empty')?.remove()
  }

  private handleSend(onSend: (text: string) => void): void {
    const text = this.inputEl.value.trim()
    if (!text) return
    this.addMessage(text, 'user')
    this.inputEl.value = ''
    onSend(text)
  }

  toggle(): void {
    this.visible = !this.visible
    this.container.style.display = this.visible ? 'flex' : 'none'
    if (this.visible) this.inputEl.focus()
  }

  hide(): void {
    this.visible = false
    this.container.style.display = 'none'
  }

  appendStream(text: string): void {
    this.hideTyping()
    this.streamText += text

    if (!this.streamText.trim()) return

    if (!this.streamEl) {
      this.streamEl = document.createElement('div')
      this.streamEl.className = 'message message-agent'
      if (this.typingEl) {
        this.messagesEl.insertBefore(this.streamEl, this.typingEl)
      } else {
        this.messagesEl.appendChild(this.streamEl)
      }
    }

    this.streamEl.textContent = this.streamText
    this.messagesEl.scrollTop = this.messagesEl.scrollHeight
  }

  finalizeStream(fullText: string): void {
    this.hideTyping()
    if (!this.streamEl) {
      if (fullText) this.addMessage(fullText, 'agent')
      return
    }
    if (!fullText) {
      this.streamEl.remove()
    } else {
      this.streamEl.innerHTML = marked.parse(fullText) as string
    }
    this.streamEl = null
    this.streamText = ''
    this.messagesEl.scrollTop = this.messagesEl.scrollHeight
  }

  appendThinkingStream(text: string): void {
    this.hideTyping()

    if (!this.thinkingStreamEl) {
      const msg = document.createElement('div')
      msg.className = 'message message-thinking'
      const header = document.createElement('div')
      header.className = 'thinking-header'
      header.textContent = 'Thinking...'
      const body = document.createElement('div')
      body.className = 'thinking-body collapsed'
      const content = document.createElement('div')
      content.className = 'thinking-content'
      body.appendChild(content)
      msg.appendChild(header)
      msg.appendChild(body)
      msg.addEventListener('click', () => {
        msg.classList.toggle('pinned')
        body.classList.toggle('collapsed')
        body.classList.toggle('expanded')
      })
      this.messagesEl.appendChild(msg)
      this.thinkingStreamEl = content
    }

    this.thinkingStreamText += text
    this.thinkingStreamEl.textContent = this.thinkingStreamText
    this.messagesEl.scrollTop = this.messagesEl.scrollHeight
  }

  finalizeThinkingStream(): void {
    if (this.thinkingStreamEl) {
      this.thinkingStreamEl.innerHTML = marked.parse(this.thinkingStreamText) as string
      this.thinkingStreamEl = null
      this.thinkingStreamText = ''
    }
  }

  addMessage(text: string, type: 'user' | 'agent' | 'tool' | 'thinking' | 'stopped'): void {
    if (type === 'user' || type === 'agent') {
      this.hideTyping()
    }
    this.removeEmptyState()
    const msg = document.createElement('div')
    msg.className = `message message-${type}`

    if (type === 'agent') {
      msg.innerHTML = marked.parse(text) as string
    } else if (type === 'thinking') {
      const header = document.createElement('div')
      header.className = 'thinking-header'
      header.textContent = 'Thinking...'
      const body = document.createElement('div')
      body.className = 'thinking-body collapsed'
      const content = document.createElement('div')
      content.className = 'thinking-content'
      content.innerHTML = marked.parse(text.replace(/^\[Thinking\]\s*/, '')) as string
      body.appendChild(content)
      msg.appendChild(header)
      msg.appendChild(body)
      msg.addEventListener('click', () => {
        msg.classList.toggle('pinned')
        body.classList.toggle('collapsed')
        body.classList.toggle('expanded')
      })
    } else {
      msg.textContent = text
    }

    // Insert before typing indicator so it stays at the bottom
    if (this.typingEl) {
      this.messagesEl.insertBefore(msg, this.typingEl)
    } else {
      this.messagesEl.appendChild(msg)
    }
    this.messagesEl.scrollTop = this.messagesEl.scrollHeight
  }

  showTyping(): void {
    if (this.typingEl) return
    this.removeEmptyState()
    this.typingEl = document.createElement('div')
    this.typingEl.className = 'typing-indicator'
    for (let i = 0; i < 3; i++) {
      const dot = document.createElement('div')
      dot.className = 'typing-dot'
      this.typingEl.appendChild(dot)
    }
    this.messagesEl.appendChild(this.typingEl)
    this.messagesEl.scrollTop = this.messagesEl.scrollHeight
  }

  hideTyping(): void {
    if (this.typingEl) {
      this.typingEl.remove()
      this.typingEl = null
    }
  }

  clearMessages(): void {
    this.messagesEl.innerHTML = ''
    this.streamEl = null
    this.streamText = ''
    this.thinkingStreamEl = null
    this.thinkingStreamText = ''
    this.showEmptyState()
  }

  setModelSwitchEnabled(enabled: boolean): void {
    this.modelSelect.disabled = !enabled
  }

  setSelectedModel(modelId: ModelId): void {
    this.modelSelect.value = modelId
    this.modelTag.innerHTML = `${ICON_CPU}<span>${MODELS[modelId].label}</span>`
  }

  updateStatus(status: string): void {
    this.statusEl.textContent = status
  }

  private generating = false

  setInputEnabled(enabled: boolean): void {
    this.inputEl.disabled = !enabled
    this.sendBtn.disabled = !enabled
    if (enabled) {
      this.generating = false
      this.sendBtn.style.display = 'flex'
      this.stopBtn.style.display = 'none'
    } else if (this.generating) {
      this.sendBtn.style.display = 'none'
      this.stopBtn.style.display = 'flex'
    }
  }

  setGenerating(generating: boolean): void {
    this.generating = generating
    if (generating) {
      this.sendBtn.style.display = 'none'
      this.stopBtn.style.display = 'flex'
    }
  }

  getElement(): HTMLElement {
    return this.host
  }
}
