import { useCallback, useEffect, useRef } from 'react'

const SPEECH_SETTINGS_KEY = 'voicemate-speech-settings'

type SpeechSettings = {
  rate: number
  pitch: number
  volume: number
}

const DEFAULT_SETTINGS: SpeechSettings = { rate: 0.9, pitch: 1, volume: 1 }

function loadSpeechSettings(): SpeechSettings {
  try {
    const stored = localStorage.getItem(SPEECH_SETTINGS_KEY)
    if (!stored) return DEFAULT_SETTINGS
    const parsed = JSON.parse(stored)
    if (!parsed || typeof parsed !== 'object') return DEFAULT_SETTINGS

    const rate = typeof parsed.rate === 'number' && parsed.rate >= 0.5 && parsed.rate <= 2
      ? parsed.rate
      : DEFAULT_SETTINGS.rate
    const pitch = typeof parsed.pitch === 'number' && parsed.pitch >= 0.5 && parsed.pitch <= 2
      ? parsed.pitch
      : DEFAULT_SETTINGS.pitch
    const volume = typeof parsed.volume === 'number' && parsed.volume >= 0 && parsed.volume <= 1
      ? parsed.volume
      : DEFAULT_SETTINGS.volume

    return { rate, pitch, volume }
  } catch {
    return DEFAULT_SETTINGS
  }
}

function speechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

function textFromIds(ids: string | null) {
  if (!ids) return ''
  return ids
    .split(/\s+/)
    .map(id => document.getElementById(id)?.textContent || '')
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function getAccessibleName(element: HTMLElement) {
  const ariaLabel = element.getAttribute('aria-label')?.trim()
  if (ariaLabel) return ariaLabel

  const labelledBy = textFromIds(element.getAttribute('aria-labelledby'))
  if (labelledBy) return labelledBy

  if (
    element instanceof HTMLInputElement ||
    element instanceof HTMLSelectElement ||
    element instanceof HTMLTextAreaElement
  ) {
    const labels = Array.from(element.labels || [])
      .map(label => label.textContent || '')
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
    if (labels) return labels

    const placeholder = element.getAttribute('placeholder')?.trim()
    if (placeholder) return placeholder
  }

  const text = (element.innerText || element.textContent || '')
    .replace(/\s+/g, ' ')
    .trim()
  if (text) return text

  return element.getAttribute('title')?.trim() || ''
}

function getRoleAndState(element: HTMLElement) {
  const role = element.getAttribute('role') || ''
  const tag = element.tagName.toLowerCase()

  if (role === 'alertdialog' || role === 'dialog') return 'dialog'
  if (role === 'status' || role === 'alert') return 'status'

  if (tag === 'button' || role === 'button') {
    if (element.hasAttribute('aria-pressed')) {
      return element.getAttribute('aria-pressed') === 'true'
        ? 'toggle button, pressed'
        : 'toggle button, not pressed'
    }
    return 'button'
  }

  if (tag === 'a' && element.hasAttribute('href')) return 'link'
  if (tag === 'summary') return 'disclosure button'
  if (/^h[1-6]$/.test(tag)) return `heading level ${tag.slice(1)}`

  if (tag === 'select' || role === 'combobox') return 'combo box, collapsed'
  if (tag === 'textarea') return 'edit, multi line'

  if (tag === 'input' && element instanceof HTMLInputElement) {
    const type = element.type
    if (type === 'checkbox') return element.checked ? 'check box, checked' : 'check box, not checked'
    if (type === 'radio') return element.checked ? 'radio button, selected' : 'radio button, not selected'
    if (type === 'range') return 'slider'
    return 'edit'
  }

  const expanded = element.getAttribute('aria-expanded')
  if (expanded) return expanded === 'true' ? 'expanded section' : 'collapsed section'

  if (
    role === 'region' ||
    role === 'navigation' ||
    role === 'main' ||
    tag === 'nav' ||
    tag === 'main' ||
    tag === 'section'
  ) {
    return 'region'
  }

  return ''
}

function getCurrentValue(element: HTMLElement) {
  if (element instanceof HTMLSelectElement) {
    return element.selectedOptions[0]?.textContent?.trim() || element.value
  }
  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
    if (element.type === 'range') {
      return element.getAttribute('aria-valuetext') || element.value
    }
    return element.value
  }
  return ''
}

function isVisible(element: HTMLElement) {
  if (element.closest('[hidden]')) return false

  // Closed <details> content can still report layout rects in some browsers.
  if (element.closest('details:not([open])') && !element.closest('summary')) return false

  if (typeof element.checkVisibility === 'function') {
    return element.checkVisibility({ checkVisibilityCSS: true, checkOpacity: true })
  }

  return element.getClientRects().length > 0
}

function getFocusableElements() {
  const selector = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    'summary',
    '[tabindex]:not([tabindex="-1"])',
    '[role="button"]:not([aria-disabled="true"])',
  ].join(',')

  return Array.from(document.querySelectorAll<HTMLElement>(selector)).filter(isVisible)
}

function describeElement(element: HTMLElement) {
  const role = getRoleAndState(element)
  const name = getAccessibleName(element)
  const parts: string[] = []

  if (role) parts.push(role)
  if (name) parts.push(name)

  if (element.hasAttribute('disabled') || element.getAttribute('aria-disabled') === 'true') {
    parts.push('unavailable')
  }

  if (element.getAttribute('aria-expanded') === 'true') parts.push('expanded')
  if (element.getAttribute('aria-expanded') === 'false') parts.push('collapsed')

  const value = getCurrentValue(element).trim()
  if (value && element instanceof HTMLInputElement && element.type === 'range') {
    parts.push(`value ${value}`)
  }

  const describedBy = textFromIds(element.getAttribute('aria-describedby'))
  if (describedBy) parts.push(describedBy.slice(0, 120))

  const shortcut = element.getAttribute('aria-keyshortcuts')?.trim()
  if (shortcut) parts.push(`shortcut ${shortcut.replace(/\+/g, ' plus ')}`)

  const description = parts.join(', ').replace(/\s+/g, ' ').trim()
  return description.slice(0, 320)
}

export function useBuiltInScreenReader(enabled: boolean) {
  const enabledRef = useRef(enabled)
  const speakRef = useRef<(message: string) => void>(() => {})
  const moveFocusRef = useRef<(delta: number) => void>(() => {})
  const readCurrentRef = useRef<() => void>(() => {})
  const readHeadingsRef = useRef<() => void>(() => {})

  useEffect(() => {
    enabledRef.current = enabled
    if (!enabled && speechSupported()) window.speechSynthesis.cancel()
  }, [enabled])

  const speak = useCallback((message: string) => {
    const text = message.replace(/\s+/g, ' ').trim()
    if (!enabledRef.current || !text || !speechSupported()) return

    window.speechSynthesis.cancel()
    const settings = loadSpeechSettings()
    const utterance = new SpeechSynthesisUtterance(text.slice(0, 500))
    utterance.lang = navigator.language || 'en-US'
    utterance.rate = settings.rate
    utterance.pitch = settings.pitch
    utterance.volume = settings.volume
    window.speechSynthesis.speak(utterance)
    if (window.speechSynthesis.paused) window.speechSynthesis.resume()
  }, [])

  const stop = useCallback(() => {
    if (speechSupported()) window.speechSynthesis.cancel()
  }, [])

  const moveFocus = useCallback((delta: number) => {
    const focusable = getFocusableElements()
    if (!focusable.length) return

    const active = document.activeElement
    const index = active instanceof HTMLElement ? focusable.indexOf(active) : -1
    const nextIndex = index === -1
      ? delta > 0 ? 0 : focusable.length - 1
      : (index + delta + focusable.length) % focusable.length

    focusable[nextIndex].focus()
  }, [])

  const readCurrent = useCallback(() => {
    const active = document.activeElement
    const target = active instanceof HTMLElement && active !== document.body
      ? active
      : document.querySelector<HTMLElement>('h1, [role="heading"]')

    if (!target) {
      speakRef.current('Nothing to read yet.')
      return
    }

    const description = describeElement(target)
    speakRef.current(description || 'Current item has no label.')
  }, [])

  const readHeadings = useCallback(() => {
    const headings = Array.from(document.querySelectorAll<HTMLElement>('h1, h2, h3, h4, h5, h6'))
      .filter(isVisible)
      .map(heading => describeElement(heading))
      .filter(Boolean)

    if (!headings.length) {
      speakRef.current('No headings found.')
      return
    }

    speakRef.current(`Headings: ${headings.slice(0, 8).join('; ')}`)
  }, [])

  useEffect(() => {
    speakRef.current = speak
    moveFocusRef.current = moveFocus
    readCurrentRef.current = readCurrent
    readHeadingsRef.current = readHeadings
  }, [speak, moveFocus, readCurrent, readHeadings])

  useEffect(() => {
    if (!enabled) return

    let timer = 0

    const onFocusIn = (event: FocusEvent) => {
      const target = event.target
      if (!(target instanceof HTMLElement)) return

      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        const description = describeElement(target)
        if (description) speakRef.current(description)
      }, 90)
    }

    document.addEventListener('focusin', onFocusIn)

    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('focusin', onFocusIn)
    }
  }, [enabled])

  useEffect(() => {
    if (!enabled) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey) return

      const key = event.key

      if (key === 'ArrowDown') {
        event.preventDefault()
        moveFocusRef.current(1)
      } else if (key === 'ArrowUp') {
        event.preventDefault()
        moveFocusRef.current(-1)
      } else if (key === ' ' || key === 'Spacebar') {
        event.preventDefault()
        readCurrentRef.current()
      } else if (key.toLowerCase() === 'h') {
        event.preventDefault()
        readHeadingsRef.current()
      } else if (key.toLowerCase() === 's') {
        event.preventDefault()
        stop()
      }
    }

    window.addEventListener('keydown', onKeyDown)

    return () => window.removeEventListener('keydown', onKeyDown)
  }, [enabled, stop])

  useEffect(() => {
    if (!enabled) return

    const timer = window.setTimeout(() => {
      const heading = document.querySelector<HTMLElement>('h1')
      const message = heading
        ? describeElement(heading)
        : 'Built-in screen reader on.'

      speakRef.current(`Built-in screen reader on. ${message}`)
    }, 350)

    return () => window.clearTimeout(timer)
  }, [enabled])

  return { announce: speak, stop, readCurrent, readHeadings, moveFocus }
}

export default useBuiltInScreenReader
