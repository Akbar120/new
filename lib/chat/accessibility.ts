// Accessibility utilities for WCAG 2.1 AA compliance

export interface A11yConfig {
  announcePolite: (message: string) => void
  announceAssertive: (message: string) => void
  trapFocus: (element: HTMLElement) => void
  releaseFocus: () => void
}

export function createAnnouncer(): A11yConfig {
  // Create live region for screen readers
  const liveRegion = document.createElement('div')
  liveRegion.setAttribute('aria-live', 'polite')
  liveRegion.setAttribute('aria-atomic', 'true')
  liveRegion.className = 'sr-only'
  document.body.appendChild(liveRegion)

  const assertiveRegion = document.createElement('div')
  assertiveRegion.setAttribute('aria-live', 'assertive')
  assertiveRegion.setAttribute('aria-atomic', 'true')
  assertiveRegion.className = 'sr-only'
  document.body.appendChild(assertiveRegion)

  const announcePolite = (message: string) => {
    liveRegion.textContent = message
  }

  const announceAssertive = (message: string) => {
    assertiveRegion.textContent = message
  }

  let previousActiveElement: HTMLElement | null = null
  let focusTrapElement: HTMLElement | null = null

  const trapFocus = (element: HTMLElement) => {
    previousActiveElement = document.activeElement as HTMLElement
    focusTrapElement = element
    
    // Find focusable elements
    const focusableElements = element.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    ) as NodeListOf<HTMLElement>
    
    const firstFocusable = focusableElements[0]
    const lastFocusable = focusableElements[focusableElements.length - 1]

    // Focus first element
    firstFocusable?.focus()

    // Handle tab trapping
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return

      if (e.shiftKey) {
        // Shift + Tab
        if (document.activeElement === firstFocusable) {
          e.preventDefault()
          lastFocusable?.focus()
        }
      } else {
        // Tab
        if (document.activeElement === lastFocusable) {
          e.preventDefault()
          firstFocusable?.focus()
        }
      }
    }

    element.addEventListener('keydown', handleKeyDown)
    element.setAttribute('data-focus-trap', 'true')
  }

  const releaseFocus = () => {
    const trappedElement = document.querySelector('[data-focus-trap="true"]') as HTMLElement
    if (trappedElement) {
      trappedElement.removeEventListener('keydown', () => {})
      trappedElement.removeAttribute('data-focus-trap')
    }
    
    if (previousActiveElement) {
      previousActiveElement.focus()
      previousActiveElement = null
    }
  }

  return {
    announcePolite,
    announceAssertive,
    trapFocus,
    releaseFocus
  }
}

// Keyboard navigation utilities
export function handleKeyboardNavigation(
  event: KeyboardEvent,
  options: {
    onEscape?: () => void
    onEnter?: () => void
    onArrowUp?: () => void
    onArrowDown?: () => void
    onArrowLeft?: () => void
    onArrowRight?: () => void
  }
) {
  switch (event.key) {
    case 'Escape':
      options.onEscape?.()
      break
    case 'Enter':
    case ' ':
      if (event.target instanceof HTMLInputElement && event.target.type === 'text') {
        // Don't interfere with text input
        return
      }
      options.onEnter?.()
      break
    case 'ArrowUp':
      options.onArrowUp?.()
      break
    case 'ArrowDown':
      options.onArrowDown?.()
      break
    case 'ArrowLeft':
      options.onArrowLeft?.()
      break
    case 'ArrowRight':
      options.onArrowRight?.()
      break
  }
}

// Color contrast utilities
export function getContrastRatio(color1: string, color2: string): number {
  // Convert colors to RGB
  const rgb1 = hexToRgb(color1)
  const rgb2 = hexToRgb(color2)
  
  if (!rgb1 || !rgb2) return 1
  
  // Calculate relative luminance
  const l1 = getRelativeLuminance(rgb1)
  const l2 = getRelativeLuminance(rgb2)
  
  // Calculate contrast ratio
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  
  return (lighter + 0.05) / (darker + 0.05)
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : null
}

function getRelativeLuminance(rgb: { r: number; g: number; b: number }): number {
  const { r, g, b } = rgb
  const sRGB = [r, g, b].map(val => {
    val = val / 255
    return val <= 0.03928 ? val / 12.92 : Math.pow((val + 0.055) / 1.055, 2.4)
  })
  
  return 0.2126 * sRGB[0] + 0.7152 * sRGB[1] + 0.0722 * sRGB[2]
}

// WCAG 2.1 AA requires a contrast ratio of at least 4.5:1 for normal text
// and 3:1 for large text (18pt+ or 14pt+ bold)
export function meetsWCAG_AA(contrastRatio: number, isLargeText: boolean = false): boolean {
  return isLargeText ? contrastRatio >= 3 : contrastRatio >= 4.5
}

// High contrast mode detection
export function isHighContrastMode(): boolean {
  if (typeof window === 'undefined') return false
  
  // Check for Windows high contrast mode
  const highContrastMediaQuery = window.matchMedia('(-ms-high-contrast: active)')
  if (highContrastMediaQuery.matches) return true
  
  // Check for forced colors mode (modern browsers)
  const forcedColorsMediaQuery = window.matchMedia('(forced-colors: active)')
  if (forcedColorsMediaQuery.matches) return true
  
  return false
}

// Reduced motion preference
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  
  const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  return mediaQuery.matches
}

// Screen reader detection (approximate)
export function isScreenReaderActive(): boolean {
  if (typeof window === 'undefined') return false
  
  // Check for common screen reader indicators
  const indicators = [
    'webkitSpeechGrammar',
    'speechSynthesis',
    'ondeviceorientationabsolute'
  ]
  
  return indicators.some(indicator => indicator in window)
}