import { createBrowserBrainIcon, updateBrowserBrainProgress, setBrowserBrainDisabled } from '@/content/browser-brain-icon'
import { ChatOverlay } from '@/content/chat-overlay'
import type { ChatSettings } from '@/content/chat-overlay'
import { executeContentTool, formatPageElementSummaries } from '@/content/tool-executors'
import type { Message } from '@/shared/messages'
import type { ToolCall } from '@kessler/gemma-agent'
import { MODELS, STORAGE_KEY_MODEL, DEFAULT_MODEL_ID, isModelId, type ModelId } from '@/shared/models'

const STORAGE_KEY = 'browser_brain_disabled_sites'
const FAST_PAGE_SNAPSHOT_MAX_LENGTH = 1200
const DEEP_PAGE_SNAPSHOT_MAX_LENGTH = 2500

function normalizeRequest(text: string): string {
  return text.trim().replace(/\s+/g, ' ')
}

function shouldAttachPageContext(text: string): boolean {
  return /\b(this|current|page|site|website|tab|article|screen|content|text|summari[sz]e|explain|what.*about|click|tap|press|button|link|input|field|form|scroll|find|read)\b/i.test(text)
}

function capturePageSnapshot(settings: ChatSettings): string {
  const title = document.title
  const url = location.href
  const body = document.body?.innerText ?? ''
  const maxLength = settings.thinking ? DEEP_PAGE_SNAPSHOT_MAX_LENGTH : FAST_PAGE_SNAPSHOT_MAX_LENGTH
  const truncated = body.length > maxLength
    ? body.slice(0, maxLength) + '\n...(truncated; use read_page_content for more)'
    : body
  const actions = formatPageElementSummaries(settings.thinking ? 12 : 8)

  return `url: ${url}\ntitle: ${title}\n\nvisible actions:\n${actions || 'none'}\n\npage text:\n${truncated}`
}

function toolError(result: unknown): string | null {
  if (!result || typeof result !== 'object' || Array.isArray(result)) return null
  const error = (result as { error?: unknown }).error
  return typeof error === 'string' ? error : null
}

function tryExecuteDirectBrowserAction(text: string): string | null {
  const request = normalizeRequest(text)
  const scrollMatch = request.match(/^(?:please\s+)?scroll\s+(up|down)(?:\s+(\d+)\s*(?:px|pixels)?)?\.?$/i)
  if (scrollMatch) {
    const direction = scrollMatch[1].toLowerCase()
    const amount = scrollMatch[2] ? Number(scrollMatch[2]) : 700
    const response = executeContentTool({ name: 'scroll_page', arguments: { direction, amount } })
    if (response && !toolError(response.result)) return `Scrolled ${direction}.`
  }

  const typeMatch = request.match(/^(?:please\s+)?(?:type|enter|fill)\s+["“]?(.+?)["”]?\s+(?:in|into|on)\s+(?:the\s+)?(.+?)\.?$/i)
  if (typeMatch) {
    const value = typeMatch[1].trim()
    const target = typeMatch[2].trim()
    if (value && target && value.length <= 300 && target.length <= 120) {
      const response = executeContentTool({ name: 'type_text', arguments: { text: value, target, label: target } })
      const error = response ? toolError(response.result) : null
      if (response && !error) return `Typed into ${target}.`
    }
  }

  const clickMatch = request.match(/^(?:please\s+)?(?:click|tap|press|open|select)\s+(?:on\s+)?(?:the\s+)?(.+?)\.?$/i)
  if (clickMatch) {
    const target = clickMatch[1].trim()
    if (target && target.length <= 120) {
      const response = executeContentTool({ name: 'click_element', arguments: { text: target, label: target } })
      const error = response ? toolError(response.result) : null
      if (response && !error) return `Clicked ${target}.`
    }
  }

  return null
}

function getSiteKey(): string {
  return location.hostname
}

async function isDisabledForSite(): Promise<boolean> {
  const data = await browser.storage.local.get(STORAGE_KEY)
  const sites = (data[STORAGE_KEY] as string[] | undefined) ?? []
  return sites.includes(getSiteKey())
}

async function setDisabledForSite(disabled: boolean): Promise<void> {
  const data = await browser.storage.local.get(STORAGE_KEY)
  const sites = (data[STORAGE_KEY] as string[] | undefined) ?? []
  const site = getSiteKey()

  if (disabled && !sites.includes(site)) {
    sites.push(site)
  } else if (!disabled) {
    const idx = sites.indexOf(site)
    if (idx !== -1) sites.splice(idx, 1)
  }

  await browser.storage.local.set({ [STORAGE_KEY]: sites })
}

export default defineContentScript({
  matches: ['<all_urls>'],
  async main() {
    let siteDisabled = await isDisabledForSite()

    const modelData = await browser.storage.local.get(STORAGE_KEY_MODEL)
    const storedModelId = modelData[STORAGE_KEY_MODEL]
    const initialModelId = isModelId(storedModelId) ? storedModelId : DEFAULT_MODEL_ID

    function safeSend(message: Message): void {
      try {
        browser.runtime.sendMessage(message).catch(() => {
          chat.updateStatus('Extension reloaded — refresh the page')
        })
      } catch {
        chat.updateStatus('Extension reloaded — refresh the page')
      }
    }

    const chat = new ChatOverlay({
      onSend(text) {
        stopped = false
        const directResponse = chat.settings.thinking ? null : tryExecuteDirectBrowserAction(text)
        if (directResponse) {
          chat.addMessage(directResponse, 'agent')
          return
        }
        chat.setGenerating(true)
        chat.setInputEnabled(false)
        chat.setModelSwitchEnabled(false)
        chat.showTyping()
        const settings = chat.settings.thinking
          ? chat.settings
          : { ...chat.settings, maxIterations: Math.min(chat.settings.maxIterations, 2) }
        const pageContext = shouldAttachPageContext(text) ? capturePageSnapshot(settings) : undefined
        safeSend({ type: 'chat:send', text, settings, pageContext } as any)
      },
      onStop() {
        stopped = true
        safeSend({ type: 'chat:stop' } as any)
        chat.finalizeThinkingStream()
        chat.finalizeStream('')
        chat.addMessage('Stopped', 'stopped')
        chat.setInputEnabled(true)
        chat.setModelSwitchEnabled(true)
      },
      onSettingsChange(settings: ChatSettings) {
        safeSend({ type: 'settings:update', settings } as any)
      },
      onClearContext() {
        safeSend({ type: 'context:clear' } as any)
      },
      onDisableSite() {
        siteDisabled = true
        setDisabledForSite(true)
        chat.hide()
        setBrowserBrainDisabled(true)
      },
      onModelSwitch(modelId: ModelId) {
        chat.setInputEnabled(false)
        chat.setModelSwitchEnabled(false)
        chat.addMessage(`Switching to ${MODELS[modelId].label}...`, 'agent')
        modelReady = false
        shownLoadingMessage = false
        safeSend({ type: 'model:switch', modelId })
      },
    })

    chat.setSelectedModel(initialModelId)

    let modelReady = false
    let shownLoadingMessage = false
    let stopped = false

    const icon = createBrowserBrainIcon(() => {
      if (siteDisabled) {
        if (confirm('Re-enable Browser Brain on this site?')) {
          siteDisabled = false
          setDisabledForSite(false)
          setBrowserBrainDisabled(false)
        }
        return
      }
      chat.toggle()
      safeSend({ type: 'chat:open' })
    })

    document.body.appendChild(icon)
    document.body.appendChild(chat.getElement())

    if (siteDisabled) {
      setBrowserBrainDisabled(true)
    }

    browser.runtime.onMessage.addListener((message: Message) => {
      switch (message.type) {
        case 'agent:response':
          if (stopped) break
          chat.finalizeThinkingStream()
          chat.finalizeStream(message.text)
          chat.setInputEnabled(true)
          chat.setModelSwitchEnabled(true)
          break

        case 'agent:chunk':
          if (stopped) break
          if (message.text.startsWith('[Tool]')) {
            chat.finalizeThinkingStream()
            chat.addMessage(message.text, 'tool')
          } else if (message.text.startsWith('[Thinking]')) {
            chat.appendThinkingStream(message.text.replace(/^\[Thinking\]\s*/, ''))
          } else if (message.text.trim()) {
            chat.finalizeThinkingStream()
            chat.appendStream(message.text)
          }
          break

        case 'agent:tool_call':
          handleToolCall(message.requestId, message.call)
          break

        case 'gpu:warning':
          chat.addMessage(message.text, 'agent')
          break

        case 'model:status':
          if (message.status === 'loading') {
            const pct = message.progress != null ? Math.round(message.progress) : 0
            updateBrowserBrainProgress(pct)
            chat.updateStatus(`Loading model... ${pct}%`)
            chat.setInputEnabled(false)
            chat.setModelSwitchEnabled(false)
            if (!shownLoadingMessage) {
              shownLoadingMessage = true
              const modelConfig = MODELS[message.modelId ?? initialModelId]
              chat.addMessage(`Loading ${modelConfig.label} (${modelConfig.downloadSize}, cached after first run).`, 'agent')
            }
          } else if (message.status === 'ready') {
            updateBrowserBrainProgress(-1)
            chat.updateStatus('Ready')
            chat.setInputEnabled(true)
            chat.setModelSwitchEnabled(true)
            if (message.modelId) {
              chat.setSelectedModel(message.modelId)
            }
            if (!modelReady) {
              modelReady = true
              chat.addMessage('Gemma 4 is ready. Ask anything about this page or request browser actions.', 'agent')
            }
          } else if (message.status === 'error') {
            updateBrowserBrainProgress(-1)
            chat.updateStatus(`Error: ${message.error}`)
            chat.setInputEnabled(true)
            chat.setModelSwitchEnabled(true)
          }
          break
      }
    })

    function handleToolCall(requestId: string, call: ToolCall): void {
      const result = executeContentTool(call)
      if (result) {
        safeSend({ type: 'tool:result', requestId, result: result.result })
      }
    }
  },
})
