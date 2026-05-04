declare namespace chrome {
  namespace runtime {
    type MessageSender = {
      tab?: {
        id?: number
      }
    }
  }
}

declare const chrome: {
  runtime: {
    sendMessage(message: unknown): Promise<unknown>
    getURL(path: string): string
    getContexts(query: unknown): Promise<unknown[]>
    onInstalled: {
      addListener(listener: () => void): void
    }
    onStartup: {
      addListener(listener: () => void): void
    }
    onMessage: {
      addListener(
        listener: (
          message: any,
          sender: chrome.runtime.MessageSender,
          sendResponse: (response?: unknown) => void,
        ) => boolean | void,
      ): void
    }
  }
  tabs: {
    sendMessage(tabId: number, message: unknown): Promise<unknown>
    query(queryInfo: unknown): Promise<Array<{ id?: number }>>
    captureVisibleTab(options?: { format?: 'png' | 'jpeg' }): Promise<string>
  }
  storage: {
    local: {
      get(keys?: string | string[] | Record<string, unknown> | null): Promise<Record<string, unknown>>
      set(items: Record<string, unknown>): Promise<void>
    }
  }
  scripting: {
    executeScript(details: {
      target: { tabId: number }
      world?: 'MAIN' | 'ISOLATED'
      func: (...args: any[]) => unknown
      args?: unknown[]
    }): Promise<Array<{ result?: unknown }>>
  }
  offscreen: {
    createDocument(options: { url: string; reasons: unknown[]; justification: string }): Promise<void>
    Reason: {
      WORKERS: unknown
    }
  }
}
