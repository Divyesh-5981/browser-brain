import type { ToolDefinition } from '@kessler/gemma-agent'

export const TOOL_DEFINITIONS: Omit<ToolDefinition, 'execute'>[] = [
  {
    name: 'read_page_content',
    description: 'Read full text or HTML from the current page. Use this before summarizing when the provided page snapshot is truncated or incomplete.',
    parameters: {
      type: 'object',
      properties: {
        selector: {
          type: 'string',
          description: 'CSS selector to target a specific element. Defaults to body.',
        },
        format: {
          type: 'string',
          description: 'Output format: "text" for plain text or "html" for raw HTML',
          enum: ['text', 'html'],
        },
      },
    },
  },
  {
    name: 'take_screenshot',
    description: 'Capture a screenshot of the currently visible page',
  },
  {
    name: 'find_page_elements',
    description: 'List visible clickable elements, links, buttons, inputs, and their selectors. Use this before clicking or typing if the selector is unknown.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Optional visible text, label, role, or selector fragment to filter elements',
        },
        limit: {
          type: 'number',
          description: 'Maximum number of elements to return. Defaults to 25.',
        },
      },
    },
  },
  {
    name: 'click_element',
    description: 'Click a visible page element. Prefer visible text or label for user requests like "click Login"; use selector when known.',
    parameters: {
      type: 'object',
      properties: {
        selector: {
          type: 'string',
          description: 'CSS selector for the element to click',
        },
        text: {
          type: 'string',
          description: 'Visible text or accessible label of the element to click',
        },
        label: {
          type: 'string',
          description: 'Accessible label, aria-label, title, or nearby label of the element to click',
        },
      },
    },
  },
  {
    name: 'type_text',
    description: 'Type text into an input, textarea, select, or contenteditable element. Prefer target/label when selector is unknown.',
    parameters: {
      type: 'object',
      properties: {
        selector: {
          type: 'string',
          description: 'CSS selector for the input element',
        },
        target: {
          type: 'string',
          description: 'Visible label, placeholder, accessible name, or field name of the input',
        },
        label: {
          type: 'string',
          description: 'Accessible label or visible label of the input',
        },
        text: {
          type: 'string',
          description: 'The text to type into the element',
        },
      },
      required: ['text'],
    },
  },
  {
    name: 'scroll_page',
    description: 'Scroll the page up or down',
    parameters: {
      type: 'object',
      properties: {
        direction: {
          type: 'string',
          description: 'Scroll direction',
          enum: ['up', 'down'],
        },
        amount: {
          type: 'number',
          description: 'Pixels to scroll. Defaults to 500.',
        },
      },
      required: ['direction'],
    },
  },
  {
    name: 'run_javascript',
    description: 'Execute JavaScript in the page context with full DOM access (document, window, etc.). Write code that reads from the DOM directly.',
    parameters: {
      type: 'object',
      properties: {
        code: {
          type: 'string',
          description: 'JavaScript code to execute. The last expression is returned as the result.',
        },
      },
      required: ['code'],
    },
  },
]
