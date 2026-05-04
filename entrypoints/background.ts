import { preloadSelectedModel, setupMessageRouter } from '@/background/message-router'
import { log } from '@/shared/logger'

export default defineBackground(() => {
  log.info('Service worker started')
  setupMessageRouter()

  chrome.runtime.onInstalled.addListener(() => {
    preloadSelectedModel().catch(e => log.error('Failed to preload selected model after install:', e))
  })

  chrome.runtime.onStartup.addListener(() => {
    preloadSelectedModel().catch(e => log.error('Failed to preload selected model after startup:', e))
  })

  // Create offscreen document eagerly so model starts loading immediately
  preloadSelectedModel().then(() => {
    log.info('Selected model preload requested')
  }).catch(e => log.error('Failed to preload selected model:', e))
})
