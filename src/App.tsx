import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import './App.css'
import AccessibilitySettings, { type AccessibilityPreferences } from './components/AccessibilitySettings'
import BuiltInReaderBar from './components/BuiltInReaderBar'
import ModeChooser, { type AppMode } from './components/ModeChooser'
import ScreenReaderHelp from './components/ScreenReaderHelp'
import useBuiltInScreenReader from './useBuiltInScreenReader'

const VoiceControls = lazy(() => import('./components/VoiceControls'))
const TextToSpeech = lazy(() => import('./components/TextToSpeech'))

const MODE_KEY = 'voicemate-mode'
const PREFERENCES_KEY = 'voicemate-preferences'

const DEFAULT_PREFERENCES: AccessibilityPreferences = {
  largeText: false,
  highContrast: false,
  voiceGuidance: true,
  reduceMotion: false,
  screenReaderMode: false,
  builtInReader: false,
}

function loadMode(): AppMode | null {
  try {
    const stored = localStorage.getItem(MODE_KEY)
    return stored === 'standard' || stored === 'blind' ? stored : null
  } catch {
    return null
  }
}

function loadPreferences(): AccessibilityPreferences {
  try {
    const stored = localStorage.getItem(PREFERENCES_KEY)
    if (!stored) return DEFAULT_PREFERENCES
    const parsed = JSON.parse(stored)
    if (!parsed || typeof parsed !== 'object') return DEFAULT_PREFERENCES

    return {
      largeText: typeof parsed.largeText === 'boolean' ? parsed.largeText : DEFAULT_PREFERENCES.largeText,
      highContrast: typeof parsed.highContrast === 'boolean' ? parsed.highContrast : DEFAULT_PREFERENCES.highContrast,
      voiceGuidance: typeof parsed.voiceGuidance === 'boolean' ? parsed.voiceGuidance : DEFAULT_PREFERENCES.voiceGuidance,
      reduceMotion: typeof parsed.reduceMotion === 'boolean' ? parsed.reduceMotion : DEFAULT_PREFERENCES.reduceMotion,
      screenReaderMode: typeof parsed.screenReaderMode === 'boolean' ? parsed.screenReaderMode : DEFAULT_PREFERENCES.screenReaderMode,
      builtInReader: typeof parsed.builtInReader === 'boolean' ? parsed.builtInReader : DEFAULT_PREFERENCES.builtInReader,
    }
  } catch {
    return DEFAULT_PREFERENCES
  }
}

function App() {
  const [mode, setMode] = useState<AppMode | null>(loadMode)
  const [text, setText] = useState('')
  const [preferences, setPreferences] = useState<AccessibilityPreferences>(loadPreferences)
  const voiceGuidanceRef = useRef(preferences.voiceGuidance)
  const screenReaderModeRef = useRef(preferences.screenReaderMode)
  const builtInReaderRef = useRef(preferences.builtInReader)
  const standardGuidanceRef = useRef(
    mode === 'standard' ? preferences.voiceGuidance : DEFAULT_PREFERENCES.voiceGuidance,
  )

  const {
    announce: announceWithReader,
    stop: stopReader,
    readCurrent,
    readHeadings,
    moveFocus,
  } = useBuiltInScreenReader(preferences.builtInReader)

  const isBlind = mode === 'blind'
  const effectiveScreenReaderMode = isBlind || preferences.screenReaderMode
  const assistiveMode = effectiveScreenReaderMode || preferences.builtInReader
  const modeAnnouncement = !mode
    ? ''
    : isBlind
      ? `Blind mode on. ${preferences.builtInReader ? 'Built-in screen reader on. ' : ''}Screen reader instructions, quick jumps and keyboard shortcuts are available.`
      : `Standard mode on.${preferences.builtInReader ? ' Built-in screen reader on.' : ''} Full visual layout is active.`

  useEffect(() => {
    voiceGuidanceRef.current = preferences.voiceGuidance
  }, [preferences.voiceGuidance])

  useEffect(() => {
    screenReaderModeRef.current = effectiveScreenReaderMode
  }, [effectiveScreenReaderMode])

  useEffect(() => {
    builtInReaderRef.current = preferences.builtInReader
  }, [preferences.builtInReader])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey) return
      if (event.key.toLowerCase() !== 'r') return

      event.preventDefault()
      setPreferences(previous => {
        const builtInReader = !previous.builtInReader
        return {
          ...previous,
          builtInReader,
          voiceGuidance: builtInReader
            ? false
            : previous.screenReaderMode
              ? false
              : standardGuidanceRef.current,
        }
      })
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    if (mode === 'standard') {
      standardGuidanceRef.current = preferences.voiceGuidance
    }
  }, [mode, preferences.voiceGuidance])

  useEffect(() => {
    try {
      localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences))
    } catch {
      // Storage can be unavailable in private browsing; settings still apply for this session.
    }
  }, [preferences])

  // Guidance is announced only when enabled, and never interrupts the user's own speech.
  const announce = useCallback((message: string) => {
    if (!message.trim()) return

    if (builtInReaderRef.current) {
      announceWithReader(message)
      return
    }

    if (screenReaderModeRef.current) return
    if (!voiceGuidanceRef.current) return
    if (!('speechSynthesis' in window)) return
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) return

    const utterance = new SpeechSynthesisUtterance(message)
    utterance.lang = 'en-US'
    utterance.rate = 1.05
    utterance.volume = 0.65
    window.speechSynthesis.speak(utterance)
  }, [announceWithReader])

  const appendText = useCallback((value: string) => {
    const trimmed = value.trim()
    if (!trimmed) return

    setText(previous => {
      if (!previous.trim()) return trimmed
      const lastLine = previous.split('\n').map(line => line.trim()).filter(Boolean).at(-1)
      if (lastLine === trimmed) return previous
      return `${previous.trimEnd()}\n${trimmed}`
    })
    announce('Text added to the speech panel.')
  }, [announce])

  const selectMode = useCallback((next: AppMode) => {
    setMode(next)

    try {
      localStorage.setItem(MODE_KEY, next)
    } catch {
      // The mode still applies for this session when storage is blocked.
    }

    setPreferences(previous => ({
      ...previous,
      screenReaderMode: next === 'blind',
      builtInReader: next === 'blind',
      voiceGuidance: next === 'blind' ? false : standardGuidanceRef.current,
    }))
  }, [])

  const toggleMode = useCallback(() => {
    selectMode(mode === 'blind' ? 'standard' : 'blind')
  }, [mode, selectMode])

  const handlePreferencesChange = useCallback(
    (next: AccessibilityPreferences) => {
      setPreferences(previous => {
        const updated = { ...next }

        if (updated.builtInReader) {
          updated.voiceGuidance = false
        } else if (!updated.screenReaderMode && !isBlind) {
          updated.voiceGuidance = standardGuidanceRef.current
        }

        if (isBlind) {
          updated.screenReaderMode = true
          updated.voiceGuidance = false
        } else if (updated.screenReaderMode && !previous.screenReaderMode) {
          updated.voiceGuidance = false
        }

        return updated
      })
    },
    [isBlind],
  )

  if (!mode) {
    return <ModeChooser onSelect={selectMode} />
  }

  return (
    <div className={`app${isBlind ? ' blind-mode' : ''}`}>
      <a className="skip-link" href="#main-content">Skip to main content</a>

      <div
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {modeAnnouncement}
      </div>

      <header className="navbar">
        <a className="brand" href="/">
          <span className="brand-icon" aria-hidden="true">V</span>
          VoiceMate
        </a>
        <span className="status">
          <span aria-hidden="true" />
          {isBlind ? 'Blind mode' : 'Accessible voice tools'}
        </span>
        <button type="button" className="mode-switch" onClick={toggleMode}>
          {isBlind ? 'Switch to Standard mode' : 'Switch to Blind mode'}
        </button>
      </header>

      <main id="main-content" tabIndex={-1} aria-labelledby="app-heading">
        {isBlind && (
          <>
            <h1 id="app-heading" className="blind-title">VoiceMate — Blind mode</h1>

            <section className="mode-note" role="note" aria-label="Blind mode status">
              <strong>Blind mode is on.</strong> Announcements are optimized for screen readers, and Alt+M, Alt+R and Alt+S shortcuts are active.
              {preferences.builtInReader && ' The built-in screen reader will read the focused control aloud.'}
            </section>

            <nav className="quick-jumps" aria-label="Quick jumps">
              <a href="#voice-controls">Voice Controls</a>
              <a href="#text-to-speech">Text to Speech</a>
              <a href="#accessibility-settings">Accessibility Settings</a>
            </nav>

            <ScreenReaderHelp />
          </>
        )}

        <p className="sr-only">
          {isBlind
            ? 'Blind mode is active. Voice Controls come first, followed by Text to Speech and Accessibility Settings. Use the header button to switch to Standard mode.'
            : 'VoiceMate has three main areas: Voice Controls, Text to Speech, and Accessibility Settings. Use Tab to move between controls, Enter or Space to activate buttons, and the skip link to jump past the header. Use the header button to switch to Blind mode.'}
        </p>

        {!isBlind && (
          <section className="hero" aria-labelledby="app-heading">
            <span className="eyebrow">YOUR PERSONAL VOICE ASSISTANT</span>
            <h1 id="app-heading">Speak freely.<br /><span>Be understood.</span></h1>
            <p>Use your voice, keyboard or screen reader to interact with VoiceMate.</p>
          </section>
        )}

        {preferences.builtInReader && (
          <BuiltInReaderBar
            onReadCurrent={readCurrent}
            onReadHeadings={readHeadings}
            onStop={stopReader}
            onMove={moveFocus}
          />
        )}

        <div className="workspace">
          <section id="voice-controls" className="panel voice-panel" aria-labelledby="voice-controls-heading" tabIndex={-1}>
            <div className="panel-heading">
              <div>
                <span className="panel-icon" aria-hidden="true">🎙️</span>
                <h2 id="voice-controls-heading">Voice Controls</h2>
                <p>Speak naturally and turn your voice into text.</p>
              </div>
              {!isBlind && <span className="step">01 / VOICE</span>}
            </div>
            <Suspense fallback={<p role="status">Loading voice controls...</p>}>
              <VoiceControls
                onUseText={appendText}
                onAnnounce={announce}
                screenReaderMode={assistiveMode}
              />
            </Suspense>
          </section>

          <Suspense fallback={<section className="panel"><p role="status">Loading text-to-speech...</p></section>}>
            <TextToSpeech
              text={text}
              onTextChange={setText}
              onAnnounce={announce}
              screenReaderMode={assistiveMode}
            />
          </Suspense>

          <AccessibilitySettings preferences={preferences} onChange={handlePreferencesChange} />
        </div>
      </main>

      {!isBlind && <footer>Made for your words, wherever you are. Accessibility matters. ✨</footer>}
    </div>
  )
}

export default App
