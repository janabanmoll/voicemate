import { useEffect, useRef, useState } from 'react'

type TextToSpeechProps = {
  text: string
  onTextChange: (value: string) => void
  onAnnounce?: (message: string) => void
  screenReaderMode?: boolean
}

type SpeechSettings = {
  rate: number
  pitch: number
  volume: number
}

const SETTINGS_KEY = 'voicemate-speech-settings'
const DEFAULT_SETTINGS: SpeechSettings = { rate: 0.9, pitch: 1, volume: 1 }

function loadSettings(): SpeechSettings {
  try {
    const stored = localStorage.getItem(SETTINGS_KEY)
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

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<T>((_resolve, reject) => {
    timeoutId = setTimeout(() => reject(new Error('The browser did not respond in time.')), ms)
  })

  return Promise.race([
    promise,
    timeout,
  ]).finally(() => {
    if (timeoutId) clearTimeout(timeoutId)
  })
}

function TextToSpeech({ text, onTextChange, onAnnounce, screenReaderMode = false }: TextToSpeechProps) {
  const [language, setLanguage] = useState('en-US')
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [voiceName, setVoiceName] = useState('')
  const [settings, setSettings] = useState<SpeechSettings>(loadSettings)
  const [speaking, setSpeaking] = useState(false)
  const [status, setStatus] = useState('Text-to-speech is ready.')
  const [error, setError] = useState('')

  const speakRef = useRef<() => void>(() => {})
  const stopRef = useRef<() => void>(() => {})

  const speechSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
    } catch {
      // Speech settings still apply for this session when storage is blocked.
    }
  }, [settings])

  useEffect(() => {
    if (!speechSupported) return

    const loadVoices = () => setVoices(window.speechSynthesis.getVoices())

    loadVoices()
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices)

    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices)
      window.speechSynthesis.cancel()
    }
  }, [speechSupported])

  const availableVoices = voices.filter(voice =>
    voice.lang.toLowerCase().startsWith(language.split('-')[0].toLowerCase()),
  )

  const stop = () => {
    if (speechSupported) window.speechSynthesis.cancel()
    setSpeaking(false)
    setStatus('Speech stopped.')
  }

  const speak = () => {
    if (!text.trim()) {
      setError('Please enter some text before reading it aloud.')
      setStatus('There is no text to read.')
      return
    }

    if (!speechSupported) {
      setError('Text-to-speech is not supported in this browser.')
      return
    }

    window.speechSynthesis.cancel()
    setError('')

    const matchingVoice =
      availableVoices.find(voice => voice.name === voiceName) ||
      availableVoices.find(voice => voice.lang.toLowerCase() === language.toLowerCase()) ||
      availableVoices[0]

    if (!matchingVoice) {
      setError(`No installed voice is available for ${language}.`)
      setStatus('A compatible voice could not be found.')
      onAnnounce?.(`No voice is installed for ${language}.`)
      return
    }

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.voice = matchingVoice
    utterance.lang = matchingVoice.lang
    utterance.rate = settings.rate
    utterance.pitch = settings.pitch
    utterance.volume = settings.volume

    utterance.onstart = () => {
      setSpeaking(true)
      setStatus('Reading your text aloud.')
    }

    utterance.onend = () => {
      setSpeaking(false)
      setStatus('Finished reading your text.')
      onAnnounce?.('Finished reading your text.')
    }

    utterance.onerror = event => {
      setSpeaking(false)

      if (event.error !== 'canceled' && event.error !== 'interrupted') {
        setError(`Speech failed: ${event.error}.`)
        setStatus('Speech could not be completed.')
        onAnnounce?.('Speech could not be completed.')
      }
    }

    window.speechSynthesis.speak(utterance)
    if (window.speechSynthesis.paused) window.speechSynthesis.resume()
  }

  useEffect(() => {
    speakRef.current = speak
    stopRef.current = stop
  })

  useEffect(() => {
    if (!screenReaderMode) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.altKey || event.ctrlKey || event.metaKey) return
      if (document.querySelector('[aria-modal="true"]')) return

      const key = event.key.toLowerCase()

      if (key === 'r') {
        event.preventDefault()
        speakRef.current()
      } else if (key === 's') {
        event.preventDefault()
        stopRef.current()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [screenReaderMode])

  const copyText = async () => {
    if (!text.trim()) {
      setError('Please enter some text before copying.')
      return
    }

    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard API unavailable')
      await withTimeout(navigator.clipboard.writeText(text), 1500)
      setError('')
      setStatus('Text copied to clipboard.')
      onAnnounce?.('Text copied to clipboard.')
    } catch {
      // Fallback for browsers or permissions that reject the async Clipboard API.
      try {
        const helper = document.createElement('textarea')
        helper.value = text
        helper.setAttribute('readonly', '')
        helper.style.position = 'fixed'
        helper.style.opacity = '0'
        document.body.appendChild(helper)
        helper.select()
        const copied = document.execCommand('copy')
        helper.remove()
        if (!copied) throw new Error('Copy command failed')
        setError('')
        setStatus('Text copied to clipboard.')
        onAnnounce?.('Text copied to clipboard.')
      } catch {
        setError('Copy failed. Select the text and copy it manually.')
      }
    }
  }

  const pasteText = async () => {
    try {
      if (!navigator.clipboard?.readText) throw new Error('Clipboard API unavailable')
      const pasted = await withTimeout(navigator.clipboard.readText(), 1500)
      if (!pasted) {
        setStatus('The clipboard is empty.')
        return
      }
      onTextChange(text ? `${text.replace(/\s+$/, '')}\n${pasted}` : pasted)
      setError('')
      setStatus('Text pasted from clipboard.')
      onAnnounce?.('Text pasted.')
    } catch {
      setError('Paste failed. Use Ctrl+V or the browser paste command instead.')
    }
  }

  const downloadText = () => {
    if (!text.trim()) {
      setError('Please enter some text before downloading.')
      return
    }

    try {
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'voicemate-text.txt'
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      setError('')
      setStatus('Text downloaded as voicemate-text.txt.')
    } catch {
      setError('Download failed. Please copy the text instead.')
    }
  }

  const clearText = () => {
    if (speechSupported) window.speechSynthesis.cancel()
    setSpeaking(false)
    onTextChange('')
    setError('')
    setStatus('Text cleared.')
  }

  const updateSetting = (key: keyof SpeechSettings, value: number) => {
    setSettings(previous => ({ ...previous, [key]: value }))
  }

  return (
    <section
      id="text-to-speech"
      className="panel"
      aria-labelledby="text-to-speech-heading"
      tabIndex={-1}
    >
      <h2 id="text-to-speech-heading">Text to Speech</h2>

      <p>Enter text or use recognized speech, then listen to it aloud.</p>

      <label htmlFor="tts-language">Reading language</label>
      <select
        id="tts-language"
        value={language}
        onChange={event => {
          stop()
          setLanguage(event.target.value)
          setVoiceName('')
          setError('')
        }}
      >
        <option value="en-US">English</option>
        <option value="hi-IN">Hindi</option>
        <option value="pa-IN">Punjabi</option>
        <option value="es-ES">Spanish</option>
        <option value="fr-FR">French</option>
        <option value="de-DE">German</option>
        <option value="ja-JP">Japanese</option>
      </select>

      <label htmlFor="tts-voice">Available voice</label>
      <select
        id="tts-voice"
        value={voiceName}
        onChange={event => setVoiceName(event.target.value)}
      >
        <option value="">Automatic voice selection</option>
        {availableVoices.map(voice => (
          <option key={`${voice.name}-${voice.lang}`} value={voice.name}>
            {voice.name} ({voice.lang}){voice.default ? ' — Default' : ''}
          </option>
        ))}
      </select>

      <div className="tts-sliders">
        <div className="tts-slider">
          <label htmlFor="tts-rate">Speed</label>
          <input
            id="tts-rate"
            type="range"
            min="0.5"
            max="2"
            step="0.1"
            value={settings.rate}
            onChange={event => updateSetting('rate', Number(event.target.value))}
          />
          <output htmlFor="tts-rate">{settings.rate.toFixed(1)}×</output>
        </div>
        <div className="tts-slider">
          <label htmlFor="tts-pitch">Pitch</label>
          <input
            id="tts-pitch"
            type="range"
            min="0.5"
            max="2"
            step="0.1"
            value={settings.pitch}
            onChange={event => updateSetting('pitch', Number(event.target.value))}
          />
          <output htmlFor="tts-pitch">{settings.pitch.toFixed(1)}</output>
        </div>
        <div className="tts-slider">
          <label htmlFor="tts-volume">Volume</label>
          <input
            id="tts-volume"
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={settings.volume}
            onChange={event => updateSetting('volume', Number(event.target.value))}
          />
          <output htmlFor="tts-volume">{Math.round(settings.volume * 100)}%</output>
        </div>
      </div>

      <label htmlFor="tts-text" className="text-label">Text to read aloud</label>
      <textarea
        id="tts-text"
        value={text}
        onChange={event => onTextChange(event.target.value)}
        rows={7}
        placeholder="Type or transfer recognized text here..."
        aria-describedby="tts-status"
      />

      <div className="text-meta">
        <span>{text.length} characters</span>
        <span>Speech settings are saved on this device</span>
      </div>

      <div className="tts-actions">
        <button type="button" onClick={copyText} disabled={!text.trim()}>Copy</button>
        <button type="button" onClick={pasteText}>Paste</button>
        <button type="button" onClick={downloadText} disabled={!text.trim()}>Download .txt</button>
        <button type="button" onClick={clearText} disabled={!text}>Clear</button>
      </div>

      <div className="speech-actions">
        <button
          type="button"
          className="speak-button"
          onClick={speak}
          aria-keyshortcuts={screenReaderMode ? 'Alt+R' : undefined}
        >
          {speaking ? 'Read again' : 'Read aloud'}
        </button>

        <button
          type="button"
          className="stop-button"
          onClick={stop}
          aria-keyshortcuts={screenReaderMode ? 'Alt+S' : undefined}
        >
          Stop speaking
        </button>
      </div>

      {screenReaderMode && (
        <p className="shortcut-hint">Alt+R reads the text aloud, and Alt+S stops speaking.</p>
      )}

      <p id="tts-status" role="status" aria-live="polite" aria-atomic="true">{status}</p>

      {error && <p className="speech-error" role="alert">{error}</p>}

      {availableVoices.length === 0 && (
        <p role="status">No browser voice is currently available for this language.</p>
      )}
    </section>
  )
}

export default TextToSpeech
