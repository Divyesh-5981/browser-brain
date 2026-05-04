import type { ToolCall, ToolResponse } from '@kessler/gemma-agent'

const MAX_CONTENT_LENGTH = 64000
const INTERACTIVE_SELECTOR = [
  'a[href]',
  'button',
  'input',
  'textarea',
  'select',
  '[role="button"]',
  '[role="link"]',
  '[role="menuitem"]',
  '[onclick]',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

function stringArg(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function normalizeText(value: string | null | undefined): string {
  return (value ?? '').replace(/\s+/g, ' ').trim()
}

function cssString(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
}

function cssIdent(value: string): string {
  return typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
    ? CSS.escape(value)
    : value.replace(/[^a-zA-Z0-9_-]/g, '\\$&')
}

function isVisible(element: HTMLElement): boolean {
  const rect = element.getBoundingClientRect()
  const style = window.getComputedStyle(element)
  return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden'
}

function isDisabled(element: HTMLElement): boolean {
  return (
    (element instanceof HTMLButtonElement ||
      element instanceof HTMLInputElement ||
      element instanceof HTMLSelectElement ||
      element instanceof HTMLTextAreaElement) &&
    element.disabled
  )
}

function elementKind(element: HTMLElement): string {
  if (element instanceof HTMLInputElement) return element.type ? `input:${element.type}` : 'input'
  if (element instanceof HTMLTextAreaElement) return 'textarea'
  if (element instanceof HTMLSelectElement) return 'select'
  if (element instanceof HTMLAnchorElement) return 'link'
  if (element instanceof HTMLButtonElement) return 'button'
  return element.getAttribute('role') || element.tagName.toLowerCase()
}

function elementLabel(element: HTMLElement): string {
  const ariaLabel = element.getAttribute('aria-label')
  if (ariaLabel) return normalizeText(ariaLabel)

  const labelledBy = element.getAttribute('aria-labelledby')
  if (labelledBy) {
    const label = labelledBy
      .split(/\s+/)
      .map(id => document.getElementById(id)?.textContent ?? '')
      .join(' ')
    if (normalizeText(label)) return normalizeText(label)
  }

  if (element.id) {
    const explicitLabel = document.querySelector(`label[for="${cssString(element.id)}"]`)?.textContent
    if (normalizeText(explicitLabel)) return normalizeText(explicitLabel)
  }

  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
    const placeholder = element.getAttribute('placeholder')
    if (placeholder) return normalizeText(placeholder)
    if (element.value && element.type !== 'password') return normalizeText(element.value)
  }

  const title = element.getAttribute('title')
  if (title) return normalizeText(title)

  return normalizeText(element.innerText || element.textContent)
}

function elementSelector(element: HTMLElement): string {
  if (element.id) return `#${cssIdent(element.id)}`

  const tag = element.tagName.toLowerCase()
  for (const attr of ['data-testid', 'data-test', 'data-cy', 'name', 'aria-label'] as const) {
    const value = element.getAttribute(attr)
    if (value) return `${tag}[${attr}="${cssString(value)}"]`
  }

  const parts: string[] = []
  let current: Element | null = element
  while (current && current !== document.documentElement && parts.length < 4) {
    let part = current.tagName.toLowerCase()
    if ((current as HTMLElement).id) {
      parts.unshift(`#${cssIdent((current as HTMLElement).id)}`)
      break
    }
    const parent: HTMLElement | null = current.parentElement as HTMLElement | null
    if (!parent) {
      parts.unshift(part)
      break
    }
    const siblings = Array.from(parent.children).filter((child: Element) => child.tagName === current?.tagName)
    if (siblings.length > 1) part += `:nth-of-type(${siblings.indexOf(current) + 1})`
    parts.unshift(part)
    current = parent
  }

  return parts.join(' > ')
}

function interactiveElements(): HTMLElement[] {
  const seen = new Set<HTMLElement>()
  return Array.from(document.querySelectorAll<HTMLElement>(INTERACTIVE_SELECTOR))
    .map(element => element.closest<HTMLElement>(INTERACTIVE_SELECTOR) ?? element)
    .filter(element => {
      if (seen.has(element) || !isVisible(element) || isDisabled(element)) return false
      seen.add(element)
      return true
    })
}

function matchesLabel(element: HTMLElement, query: string): boolean {
  const label = elementLabel(element).toLowerCase()
  const target = query.toLowerCase()
  return label === target || label.includes(target)
}

function findElementBySelectorOrText(args: Record<string, unknown>): HTMLElement | null {
  const selector = stringArg(args.selector)
  if (selector) return document.querySelector(selector) as HTMLElement | null

  const text = stringArg(args.text) || stringArg(args.label) || stringArg(args.name)
  if (!text) return null

  const elements = interactiveElements()
  return elements.find(element => elementLabel(element).toLowerCase() === text.toLowerCase())
    ?? elements.find(element => matchesLabel(element, text))
    ?? null
}

function findInputBySelectorOrTarget(args: Record<string, unknown>): HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | HTMLElement | null {
  const selector = stringArg(args.selector)
  if (selector) return document.querySelector(selector) as HTMLElement | null

  const target = stringArg(args.target) || stringArg(args.label) || stringArg(args.placeholder) || stringArg(args.name)
  if (!target) return null

  const inputs = Array.from(document.querySelectorAll<HTMLElement>('input, textarea, select, [contenteditable="true"]'))
    .filter(element => isVisible(element) && !isDisabled(element))

  return inputs.find(element => elementLabel(element).toLowerCase() === target.toLowerCase())
    ?? inputs.find(element => matchesLabel(element, target))
    ?? null
}

export function formatPageElementSummaries(limit = 25, query = ''): string {
  const target = query.toLowerCase()
  return interactiveElements()
    .map((element, index) => ({
      index: index + 1,
      kind: elementKind(element),
      label: elementLabel(element).slice(0, 90) || 'unlabeled',
      selector: elementSelector(element),
    }))
    .filter(item => !target || `${item.kind} ${item.label} ${item.selector}`.toLowerCase().includes(target))
    .slice(0, limit)
    .map(item => `${item.index}. ${item.kind} "${item.label}" selector: ${item.selector}`)
    .join('\n')
}

function readPageContent(args: Record<string, unknown>): ToolResponse {
  const selector = stringArg(args.selector) || 'body'
  const format = stringArg(args.format) || 'text'

  const element = document.querySelector(selector) as HTMLElement | null
  if (!element) {
    return { name: 'read_page_content', result: { error: `No element found for selector: ${selector}` } }
  }

  let content = format === 'html' ? element.innerHTML : element.innerText
  const truncated = content.length > MAX_CONTENT_LENGTH
  if (truncated) {
    content = content.slice(0, MAX_CONTENT_LENGTH) + '\n...(truncated)'
  }

  return { name: 'read_page_content', result: { url: location.href, title: document.title, content, truncated } }
}

function findPageElements(args: Record<string, unknown>): ToolResponse {
  const limit = Math.min(Math.max(Number(args.limit) || 25, 1), 50)
  const query = stringArg(args.query)
  const elements = formatPageElementSummaries(limit, query)
  return { name: 'find_page_elements', result: { elements: elements || 'No matching visible page elements found.' } }
}

function clickElement(args: Record<string, unknown>): ToolResponse {
  const element = findElementBySelectorOrText(args)
  if (!element) {
    const available = formatPageElementSummaries(20)
    return {
      name: 'click_element',
      result: {
        error: 'No matching clickable element found. Provide selector or visible text.',
        available,
      },
    }
  }

  element.scrollIntoView({ block: 'center', inline: 'center' })
  element.focus({ preventScroll: true })
  element.click()

  return {
    name: 'click_element',
    result: {
      clicked: `${elementKind(element)}: ${elementLabel(element).slice(0, 80)}`,
      selector: elementSelector(element),
    },
  }
}

function typeText(args: Record<string, unknown>): ToolResponse {
  const text = stringArg(args.text)
  const element = findInputBySelectorOrTarget(args)
  if (!element) {
    return { name: 'type_text', result: { error: 'No matching input found. Provide selector or target label.' } }
  }

  element.scrollIntoView({ block: 'center', inline: 'center' })
  element.focus({ preventScroll: true })

  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
    element.value = text
  } else if (element instanceof HTMLSelectElement) {
    element.value = text
  } else {
    element.textContent = text
  }

  element.dispatchEvent(new InputEvent('input', { bubbles: true, data: text }))
  element.dispatchEvent(new Event('change', { bubbles: true }))

  return { name: 'type_text', result: { typed: text, into: elementSelector(element) } }
}

function scrollPage(args: Record<string, unknown>): ToolResponse {
  const direction = stringArg(args.direction)
  const amount = (args.amount as number) || 500
  const pixels = direction === 'up' ? -amount : amount

  window.scrollBy({ top: pixels, behavior: 'smooth' })

  return { name: 'scroll_page', result: { scrolled: `${direction} ${amount}px` } }
}

export function executeContentTool(call: ToolCall): ToolResponse | null {
  try {
    switch (call.name) {
      case 'read_page_content': return readPageContent(call.arguments)
      case 'find_page_elements': return findPageElements(call.arguments)
      case 'click_element': return clickElement(call.arguments)
      case 'type_text': return typeText(call.arguments)
      case 'scroll_page': return scrollPage(call.arguments)
      default: return null
    }
  } catch (e) {
    return { name: call.name, result: { error: `Tool ${call.name} failed: ${e instanceof Error ? e.message : e}` } }
  }
}
