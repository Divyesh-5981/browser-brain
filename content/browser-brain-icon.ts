const ICON_ID = 'browser-brain-icon'
const PROGRESS_ARC_ID = 'browser-brain-progress-arc'
const LAUNCHER_SIZE = 38
const BROWSER_BRAIN_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="28" height="28">
  <defs>
    <linearGradient id="bb-launcher-stroke" x1="10" y1="9" x2="38" y2="39" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#7dd3fc"/>
      <stop offset="45%" stop-color="#a78bfa"/>
      <stop offset="100%" stop-color="#c084fc"/>
    </linearGradient>
  </defs>
  <rect x="6" y="6" width="36" height="36" rx="9" fill="#090d18"/>
  <rect x="14" y="13" width="20" height="22" rx="5" fill="none" stroke="url(#bb-launcher-stroke)" stroke-width="2.3"/>
  <path d="M10.5 18H14M10.5 24H14M10.5 30H14M34 18h3.5M34 24h3.5M34 30h3.5M19 9.5V13M24 9.5V13M29 9.5V13M19 35v3.5M24 35v3.5M29 35v3.5" stroke="url(#bb-launcher-stroke)" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M26 15.5L17.8 27H23l-1.2 6.2L30.3 21.7H25z" fill="white" opacity="0.94"/>
  <circle cx="31" cy="17" r="2" fill="#7dd3fc"/>
  <circle cx="17" cy="31" r="2" fill="#c084fc"/>
</svg>`

const BROWSER_BRAIN_DISABLED_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="28" height="28">
  <rect x="6" y="6" width="36" height="36" rx="9" fill="#090d18" opacity="0.72"/>
  <rect x="14" y="13" width="20" height="22" rx="5" fill="none" stroke="#64748b" stroke-width="2.3" opacity="0.72"/>
  <path d="M10.5 18H14M10.5 24H14M10.5 30H14M34 18h3.5M34 24h3.5M34 30h3.5M19 9.5V13M24 9.5V13M29 9.5V13M19 35v3.5M24 35v3.5M29 35v3.5" stroke="#94a3b8" stroke-width="1.8" stroke-linecap="round" opacity="0.46"/>
  <path d="M26 15.5L17.8 27H23l-1.2 6.2L30.3 21.7H25z" fill="#94a3b8" opacity="0.5"/>
  <line x1="9" y1="9" x2="39" y2="39" stroke="#fb7185" stroke-width="3" stroke-linecap="round" opacity="0.88"/>
</svg>`

const PROGRESS_SIZE = LAUNCHER_SIZE
const PROGRESS_STROKE_WIDTH = 2.25
const PROGRESS_PADDING = 2.75
const PROGRESS_RADIUS = (PROGRESS_SIZE - PROGRESS_STROKE_WIDTH - PROGRESS_PADDING * 2) / 2
const PROGRESS_CIRCUMFERENCE = 2 * Math.PI * PROGRESS_RADIUS

function createProgressRing(): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', `0 0 ${PROGRESS_SIZE} ${PROGRESS_SIZE}`)
  svg.setAttribute('width', String(PROGRESS_SIZE))
  svg.setAttribute('height', String(PROGRESS_SIZE))
  Object.assign(svg.style, {
    position: 'absolute',
    inset: '0',
    transform: 'rotate(-90deg)',
    transformOrigin: 'center',
    opacity: '0',
    pointerEvents: 'none',
    zIndex: '2',
    overflow: 'visible',
  })

  // Background track
  const bgCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
  bgCircle.setAttribute('cx', String(PROGRESS_SIZE / 2))
  bgCircle.setAttribute('cy', String(PROGRESS_SIZE / 2))
  bgCircle.setAttribute('r', String(PROGRESS_RADIUS))
  bgCircle.setAttribute('fill', 'none')
  bgCircle.setAttribute('stroke', 'rgba(167, 139, 250, 0.18)')
  bgCircle.setAttribute('stroke-width', String(PROGRESS_STROKE_WIDTH))
  svg.appendChild(bgCircle)

  // Progress arc
  const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
  circle.setAttribute('cx', String(PROGRESS_SIZE / 2))
  circle.setAttribute('cy', String(PROGRESS_SIZE / 2))
  circle.setAttribute('r', String(PROGRESS_RADIUS))
  circle.setAttribute('fill', 'none')
  circle.setAttribute('stroke', '#a78bfa')
  circle.setAttribute('stroke-width', String(PROGRESS_STROKE_WIDTH))
  circle.setAttribute('stroke-linecap', 'round')
  circle.setAttribute('stroke-dasharray', String(PROGRESS_CIRCUMFERENCE))
  circle.setAttribute('stroke-dashoffset', String(PROGRESS_CIRCUMFERENCE))
  circle.style.transition = 'stroke-dashoffset 0.3s ease'
  circle.id = PROGRESS_ARC_ID
  svg.appendChild(circle)

  return svg
}

export function createBrowserBrainIcon(onClick: () => void): HTMLElement {
  const container = document.createElement('div')
  container.id = ICON_ID
  container.title = 'Browser Brain'

  Object.assign(container.style, {
    position: 'fixed',
    bottom: '20px',
    right: '20px',
    width: `${LAUNCHER_SIZE}px`,
    height: `${LAUNCHER_SIZE}px`,
    cursor: 'pointer',
    zIndex: '2147483646',
    borderRadius: '11px',
    background: 'linear-gradient(145deg, rgba(8, 12, 22, 0.94), rgba(14, 20, 34, 0.86))',
    border: '1px solid rgba(226, 232, 240, 0.12)',
    backdropFilter: 'blur(14px) saturate(145%)',
    boxShadow: '0 14px 36px rgba(0, 0, 0, 0.34), 0 0 0 1px rgba(255, 255, 255, 0.04)',
    transition: 'transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxSizing: 'border-box',
    overflow: 'visible',
    lineHeight: '0',
  })

  // Browser Brain SVG centered
  const iconWrapper = document.createElement('div')
  iconWrapper.innerHTML = BROWSER_BRAIN_SVG
  Object.assign(iconWrapper.style, {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'absolute',
    inset: '0',
    width: '100%',
    height: '100%',
    zIndex: '1',
    filter: 'drop-shadow(0 5px 12px rgba(167, 139, 250, 0.22))',
  })
  container.appendChild(iconWrapper)

  // Progress ring overlay
  const progressRing = createProgressRing()
  container.appendChild(progressRing)

  container.addEventListener('mouseenter', () => {
    container.style.transform = 'translateY(-2px) scale(1.04)'
    container.style.borderColor = 'rgba(167, 139, 250, 0.34)'
    container.style.boxShadow = '0 18px 44px rgba(0, 0, 0, 0.42), 0 0 28px rgba(167, 139, 250, 0.18)'
  })

  container.addEventListener('mouseleave', () => {
    container.style.transform = 'scale(1)'
    container.style.borderColor = 'rgba(226, 232, 240, 0.12)'
    container.style.boxShadow = '0 14px 36px rgba(0, 0, 0, 0.34), 0 0 0 1px rgba(255, 255, 255, 0.04)'
  })

  container.addEventListener('click', onClick)

  return container
}

export function setBrowserBrainDisabled(disabled: boolean): void {
  const container = document.getElementById(ICON_ID)
  if (!container) return

  const iconWrapper = container.querySelector('div')
  if (iconWrapper) {
    iconWrapper.innerHTML = disabled ? BROWSER_BRAIN_DISABLED_SVG : BROWSER_BRAIN_SVG
  }

  container.title = disabled ? 'Browser Brain (disabled on this site)' : 'Browser Brain'
  container.style.boxShadow = disabled
    ? '0 10px 28px rgba(15, 23, 42, 0.32)'
    : '0 14px 36px rgba(0, 0, 0, 0.34), 0 0 0 1px rgba(255, 255, 255, 0.04)'
}

/** Update progress ring: 0-100, or -1 to hide */
export function updateBrowserBrainProgress(progress: number): void {
  const arc = document.getElementById(ICON_ID)?.querySelector(`#${PROGRESS_ARC_ID}`) as SVGCircleElement | null
  if (!arc) return

  const svg = arc.parentElement as SVGSVGElement | null

  if (progress < 0) {
    if (svg) svg.style.opacity = '0'
    return
  }

  if (svg) svg.style.opacity = '1'
  const clampedProgress = Math.max(0, Math.min(progress, 99))
  const offset = PROGRESS_CIRCUMFERENCE - (clampedProgress / 100) * PROGRESS_CIRCUMFERENCE
  arc.setAttribute('stroke-dashoffset', String(offset))
}
