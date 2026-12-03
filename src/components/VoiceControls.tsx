import { useCallback, useEffect, useRef, useState } from 'react'

type VoiceControlsProps = {
  onUseText?: (value: string) => void
  onAnnounce?: (message: string) => void
  screenReaderMode?: boolean
}

type SpeechRecognitionAlternativeType = {
  transcript: string
}

type SpeechRecognitionResultType = {
  isFinal: boolean
  [index: number]: SpeechRecognitionAlternativeType
}

type SpeechRecognitionEventType = {
  resultIndex: number
  results: ArrayLike<SpeechRecognitionResultType>
}

type SpeechRecognitionErrorType = {
  error: string
}

type SpeechRecognitionType = {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  onstart: (() => void) | null
  onresult: ((event: SpeechRecognitionEventType) => void) | null
  onerror: ((event: SpeechRecognitionErrorType) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionType
  webkitSpeechRecognition?: new () => SpeechRecognitionType
}

type WebsiteCommand = {
  name: string
  url: string
  mobileUrl?: string
  phrases: string[]
}

const MAX_TEXT_LENGTH = 5000
const RESTART_DELAY = 350
const START_TIMEOUT_DELAY = 15000
const COMMAND_REPEAT_DELAY = 1200
const SILENCE_STOP_DELAY = 5000
const WEBSITE_PERMISSION_KEY = 'voicemate-website-permission'

const websiteCommands: WebsiteCommand[] = [
  {
    name: 'YouTube',
    url: 'https://www.youtube.com/',
    phrases: ['open youtube', 'youtube kholo', 'youtube khol do', 'यूट्यूब खोलो', 'यूट्यूब खोल दो', 'ਯੂਟਿਊਬ ਖੋਲ੍ਹੋ', 'ਯੂਟਿਊਬ ਖੋਲ੍ਹ ਦਿਓ'],
  },
  {
    name: 'Google Maps',
    url: 'https://maps.google.com/',
    phrases: ['open google maps', 'google maps kholo', 'maps kholo', 'गूगल मैप्स खोलो', 'गूगल मैप खोलो', 'ਗੂਗਲ ਮੈਪਸ ਖੋਲ੍ਹੋ'],
  },
  {
    name: 'WhatsApp',
    url: 'https://web.whatsapp.com/',
    mobileUrl: 'https://wa.me/',
    phrases: ['open whatsapp', 'open whats app', 'whatsapp kholo', 'whatsapp khol do', 'व्हाट्सऐप खोलो', 'व्हाट्सएप खोलो', 'ਵਟਸਐਪ ਖੋਲ੍ਹੋ'],
  },
  {
    name: 'Discord',
    url: 'https://discord.com/app',
    phrases: ['open discord', 'discord kholo', 'discord khol do', 'डिस्कॉर्ड खोलो', 'ਡਿਸਕਾਰਡ ਖੋਲ੍ਹੋ'],
  },
  {
    name: 'ChatGPT',
    url: 'https://chatgpt.com/',
    phrases: ['open chatgpt', 'open chat gpt', 'chatgpt kholo', 'चैटजीपीटी खोलो', 'ਚੈਟਜੀਪੀਟੀ ਖੋਲ੍ਹੋ'],
  },
  {
    name: 'GitHub',
    url: 'https://github.com/',
    phrases: ['open github', 'github kholo', 'github khol do', 'गिटहब खोलो', 'ਗਿੱਟਹੱਬ ਖੋਲ੍ਹੋ'],
  },
  {
    name: 'Instagram',
    url: 'https://www.instagram.com/',
    phrases: ['open instagram', 'instagram kholo', 'instagram khol do', 'इंस्टाग्राम खोलो', 'ਇੰਸਟਾਗ੍ਰਾਮ ਖੋਲ੍ਹੋ'],
  },
  {
    name: 'Facebook',
    url: 'https://www.facebook.com/',
    phrases: ['open facebook', 'facebook kholo', 'facebook khol do', 'फेसबुक खोलो', 'ਫੇਸਬੁੱਕ ਖੋਲ੍ਹੋ'],
  },
  {
    name: 'Gmail',
    url: 'https://mail.google.com/',
    phrases: ['open gmail', 'gmail kholo', 'gmail khol do', 'जीमेल खोलो', 'ਜੀਮੇਲ ਖੋਲ੍ਹੋ'],
  },
  {
    name: 'Google',
    url: 'https://www.google.com/',
    phrases: ['open google', 'google kholo', 'google khol do', 'गूगल खोलो', 'ਗੂਗਲ ਖੋਲ੍ਹੋ'],
  },
  {
    name: 'Netflix',
    url: 'https://www.netflix.com/',
    phrases: ['open netflix', 'netflix kholo', 'netflix khol do', 'नेटफ्लिक्स खोलो', 'ਨੈੱਟਫਲਿਕਸ ਖੋਲ੍ਹੋ'],
  },
  {
    name: 'Amazon',
    url: 'https://www.amazon.in/',
    phrases: ['open amazon', 'amazon kholo', 'amazon khol do', 'अमेज़न खोलो', 'ਐਮਾਜ਼ਾਨ ਖੋਲ੍ਹੋ'],
  },
  {
    name: 'Wikipedia',
    url: 'https://www.wikipedia.org/',
    phrases: ['open wikipedia', 'wikipedia kholo', 'wikipedia khol do', 'विकिपीडिया खोलो', 'ਵਿਕੀਪੀਡੀਆ ਖੋਲ੍ਹੋ'],
  },
  {
    name: 'TikTok',
    url: 'https://www.tiktok.com/',
    phrases: ['open tiktok', 'tiktok kholo', 'tiktok khol do', 'टिकटॉक खोलो', 'ਟਿਕਟਾਕ ਖੋਲ੍ਹੋ'],
  },
  {
    name: 'Spotify',
    url: 'https://open.spotify.com/',
    phrases: ['open spotify', 'spotify kholo', 'spotify khol do', 'स्पॉटिफाई खोलो', 'ਸਪੌਟੀਫਾਈ ਖੋਲ੍ਹੋ'],
  },
  {
    name: 'Telegram',
    url: 'https://t.me/',
    phrases: ['open telegram', 'telegram kholo', 'telegram khol do', 'टेलीग्राम खोलो', 'ਟੈਲੀਗ੍ਰਾਮ ਖੋਲ੍ਹੋ'],
  },
  {
    name: 'X',
    url: 'https://x.com/',
    phrases: ['open x app', 'open twitter', 'twitter kholo', 'twitter khol do', 'ट्विटर खोलो', 'ਟਵਿੱਟਰ ਖੋਲ੍ਹੋ'],
  },
  {
    name: 'LinkedIn',
    url: 'https://www.linkedin.com/',
    phrases: ['open linkedin', 'linkedin kholo', 'linkedin khol do', 'लिंक्डइन खोलो', 'ਲਿੰਕਡਇਨ ਖੋਲ੍ਹੋ'],
  },
  {
    name: 'Reddit',
    url: 'https://www.reddit.com/',
    phrases: ['open reddit', 'reddit kholo', 'reddit khol do', 'रेडिट खोलो', 'ਰੈਡਿਟ ਖੋਲ੍ਹੋ'],
  },
  {
    name: 'Zoom',
    url: 'https://zoom.us/',
    phrases: ['open zoom', 'zoom kholo', 'zoom khol do', 'ज़ूम खोलो', 'ਜ਼ੂਮ ਖੋਲ੍ਹੋ'],
  },
]

function normalizeText(value: string) {
  return value
    .toLocaleLowerCase()
    .replace(/[.,!?;:।॥]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function findWebsiteCommand(value: string) {
  const normalized = normalizeText(value)
  const commands = websiteCommands
    .flatMap(command => command.phrases.map(phrase => ({ command, phrase })))
    .sort((a, b) => b.phrase.length - a.phrase.length)

  return commands.find(({ phrase }) =>
    new RegExp(`(^|\\s)${escapeRegex(normalizeText(phrase))}(?=\\s|$)`, 'i').test(normalized),
  )
}

function removeCommand(value: string, phrase: string) {
  return value
    .replace(new RegExp(`(^|\\s)${escapeRegex(phrase)}(?=\\s|$)`, 'ig'), ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function removeAllWebsiteCommands(value: string) {
  let result = value

  const phrases = websiteCommands
    .flatMap(command => command.phrases)
    .sort((a, b) => b.length - a.length)

  for (const phrase of phrases) {
    result = removeCommand(result, phrase)
  }

  return result.replace(/\s+/g, ' ').trim()
}

function isMobileBrowser() {
  const userAgent = navigator.userAgent || ''
  return /android|iphone|ipad|ipod/i.test(userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

function readWebsitePermission() {
  try {
    return localStorage.getItem(WEBSITE_PERMISSION_KEY) === 'granted'
  } catch {
    return false
  }
}

function VoiceControls({ onUseText, onAnnounce, screenReaderMode = false }: VoiceControlsProps) {
  const [language, setLanguage] = useState('en-GB')
  const [voiceText, setVoiceText] = useState('')
  const [interimText, setInterimText] = useState('')
  const [listening, setListening] = useState(false)
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('Microphone ready. Press Start Microphone when you are ready.')
  const [announcedText, setAnnouncedText] = useState('')
  const [websitePermission, setWebsitePermission] = useState(readWebsitePermission)
  const [pendingWebsiteCommand, setPendingWebsiteCommand] = useState<WebsiteCommand | null>(null)

  const dialogRef = useRef<HTMLDivElement | null>(null)
  const denyButtonRef = useRef<HTMLButtonElement | null>(null)
  const focusReturnRef = useRef<HTMLElement | null>(null)
  const recognitionRef = useRef<SpeechRecognitionType | null>(null)
  const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const commandResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const startTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const startRecognitionRef = useRef<() => void>(() => {})
  const mountedRef = useRef(false)
  const listeningRef = useRef(false)
  const startingRef = useRef(false)
  const languageRef = useRef('en-GB')
  const voiceTextRef = useRef('')
  const sessionBaseTextRef = useRef('')
  const recognitionFinalTextRef = useRef('')
  const processedFinalResultsRef = useRef<Map<number, string>>(new Map())
  const handledWebsiteCommandRef = useRef('')
  const shouldRestartRef = useRef(true)
  const audioContextRef = useRef<AudioContext | null>(null)

  const playSound = useCallback((frequency: number, duration = 80) => {
    try {
      if (!audioContextRef.current) {
        const AudioContextConstructor =
          window.AudioContext ||
          (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (!AudioContextConstructor) return
        audioContextRef.current = new AudioContextConstructor()
      }

      const context = audioContextRef.current
      if (context.state === 'suspended') void context.resume()

      const oscillator = context.createOscillator()
      const gain = context.createGain()

      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(frequency, context.currentTime)
      gain.gain.setValueAtTime(0.0001, context.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.045, context.currentTime + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration / 1000)

      oscillator.connect(gain)
      gain.connect(context.destination)
      oscillator.start()
      oscillator.stop(context.currentTime + duration / 1000 + 0.02)

      oscillator.onended = () => {
        oscillator.disconnect()
        gain.disconnect()
      }
    } catch {
      return
    }
  }, [])

  const updateText = useCallback((value: string) => {
    const next = value.slice(0, MAX_TEXT_LENGTH)
    voiceTextRef.current = next
    setVoiceText(next)
  }, [])

  const openWebsite = useCallback((command: WebsiteCommand) => {
    const mobileBrowser = isMobileBrowser()
    const url = mobileBrowser ? command.mobileUrl || command.url : command.url

    const reportOpened = () => {
      setStatus(`Opening ${command.name}${mobileBrowser ? ' app or website' : ''}...`)
      setError('')
      playSound(1000, 75)
      onAnnounce?.(`Opening ${command.name}${mobileBrowser ? ' app or website' : ''}.`)
    }

    const reportBlocked = () => {
      setStatus('Could not open the website.')
      setError('The browser could not open this website. Try opening it manually.')
      onAnnounce?.('The browser could not open the website.')
    }

    if (mobileBrowser) {
      reportOpened()
      try {
        window.location.assign(url)
      } catch {
        reportBlocked()
      }
      return
    }

    const newTab = window.open(url, '_blank')
    if (newTab) {
      newTab.opener = null
      reportOpened()
    } else {
      reportBlocked()
    }
  }, [onAnnounce, playSound])

  const resetSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current)

    silenceTimerRef.current = setTimeout(() => {
      const activeRecognition = recognitionRef.current
      silenceTimerRef.current = null
      if (!mountedRef.current || !activeRecognition || !shouldRestartRef.current) return

      shouldRestartRef.current = false
      recognitionRef.current = null
      listeningRef.current = false
      startingRef.current = false
      setListening(false)
      setStarting(false)
      setInterimText('')
      try {
        activeRecognition.abort()
      } catch {
        // The recognition session may already be inactive.
      }
      setStatus('Microphone stopped after 5 seconds of silence')
      setError('')
      onAnnounce?.('Microphone stopped after silence.')
    }, SILENCE_STOP_DELAY)
  }, [onAnnounce])

  const confirmWebsiteOpen = useCallback(() => {
    if (!pendingWebsiteCommand) return

    const command = pendingWebsiteCommand

    try {
      localStorage.setItem(WEBSITE_PERMISSION_KEY, 'granted')
    } catch {
      setError('Permission could not be saved. It may need to be granted again after refresh.')
    }

    setWebsitePermission(true)
    setPendingWebsiteCommand(null)
    openWebsite(command)
  }, [openWebsite, pendingWebsiteCommand])

  const denyWebsiteOpen = useCallback(() => {
    setPendingWebsiteCommand(null)
    setStatus('Website permission denied')
    playSound(420, 90)
    onAnnounce?.('Website permission denied.')
  }, [onAnnounce, playSound])

  useEffect(() => {
    if (!pendingWebsiteCommand) return

    focusReturnRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null

    shouldRestartRef.current = false
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current)
      restartTimerRef.current = null
    }
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current)
      silenceTimerRef.current = null
    }
    const activeRecognition = recognitionRef.current
    recognitionRef.current = null
    listeningRef.current = false
    startingRef.current = false
    const pauseStateTimer = setTimeout(() => {
      setListening(false)
      setStarting(false)
      setInterimText('')
    }, 0)
    if (activeRecognition) {
      try {
        activeRecognition.abort()
      } catch {
        // The browser may have already discarded the recognition session.
      }
    }

    const backgroundElements = Array.from(document.querySelectorAll<HTMLElement>(
      '.navbar, .hero, .panel:not(.voice-panel), footer',
    ))
    const previousAriaHidden = backgroundElements.map(element => element.getAttribute('aria-hidden'))
    const previousInert = backgroundElements.map(element => element.hasAttribute('inert'))
    backgroundElements.forEach(element => {
      element.setAttribute('aria-hidden', 'true')
      element.setAttribute('inert', '')
    })

    const focusTimer = setTimeout(() => denyButtonRef.current?.focus(), 0)

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        denyWebsiteOpen()
        return
      }

      if (event.key !== 'Tab' || !dialogRef.current) return

      const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )
      if (!focusable.length) return

      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    window.addEventListener('keydown', onKeyDown)

    return () => {
      clearTimeout(focusTimer)
      clearTimeout(pauseStateTimer)
      window.removeEventListener('keydown', onKeyDown)
      backgroundElements.forEach((element, index) => {
        if (previousAriaHidden[index] === null) element.removeAttribute('aria-hidden')
        else element.setAttribute('aria-hidden', previousAriaHidden[index] as string)
        if (!previousInert[index]) element.removeAttribute('inert')
      })
      focusReturnRef.current?.focus()
    }
  }, [denyWebsiteOpen, pendingWebsiteCommand])

  const startRecognition = useCallback(() => {
    if (!mountedRef.current || !shouldRestartRef.current) return
    if (startingRef.current || listeningRef.current) return

    const speechWindow = window as SpeechWindow
    const Recognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition

    try {
      if (!Recognition) {
        setError('Speech recognition is not supported. Please use the latest Chrome or Edge.')
        setStatus('Speech recognition unavailable')
        onAnnounce?.('Speech recognition is not supported in this browser.')
        return
      }
      const recognition: SpeechRecognitionType = new Recognition()

      recognition.lang = languageRef.current
      recognition.continuous = true
      recognition.interimResults = true
      recognition.maxAlternatives = 1

      recognitionRef.current = recognition
      startingRef.current = true
      setStarting(true)
      setError('')
      setStatus('Starting microphone...')

      recognition.onstart = () => {
        if (!mountedRef.current || recognitionRef.current !== recognition) return

        if (startTimeoutRef.current) {
          clearTimeout(startTimeoutRef.current)
          startTimeoutRef.current = null
        }

        startingRef.current = false
        listeningRef.current = true
        if (!sessionBaseTextRef.current) {
          sessionBaseTextRef.current = voiceTextRef.current
        }
        recognitionFinalTextRef.current = ''
        processedFinalResultsRef.current.clear()
        setStarting(false)
        setListening(true)
        setInterimText('')
        setAnnouncedText('')
        setError('')
        setStatus('Listening — speak naturally')
        onAnnounce?.('Microphone active.')

        if (!silenceTimerRef.current) resetSilenceTimer()
      }

      recognition.onresult = (event: SpeechRecognitionEventType) => {
        if (!mountedRef.current || recognitionRef.current !== recognition) return

        resetSilenceTimer()

        let completeInterimText = ''
        let changedFinalText = ''

        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i]
          const transcript = String(result[0]?.transcript || '').trim()

          if (!transcript) continue

          if (result.isFinal) {
            if (i >= event.resultIndex) {
              if (processedFinalResultsRef.current.get(i) !== transcript) {
                processedFinalResultsRef.current.set(i, transcript)
                changedFinalText += `${changedFinalText ? ' ' : ''}${transcript}`
              }
            }
          } else if (i >= event.resultIndex) {
            completeInterimText += `${completeInterimText ? ' ' : ''}${transcript}`
          }
        }

        const commandMatch = findWebsiteCommand(changedFinalText)

        if (commandMatch) {
          const commandName = commandMatch.command.name

          if (handledWebsiteCommandRef.current !== commandName) {
            handledWebsiteCommandRef.current = commandName

            if (commandResetTimerRef.current) clearTimeout(commandResetTimerRef.current)
            commandResetTimerRef.current = setTimeout(() => {
              handledWebsiteCommandRef.current = ''
            }, COMMAND_REPEAT_DELAY)

            if (readWebsitePermission()) {
              openWebsite(commandMatch.command)
            } else {
              setPendingWebsiteCommand(commandMatch.command)
              setStatus(`Permission required to open ${commandName}`)
              onAnnounce?.(`Permission required to open ${commandName}.`)
            }
          }
        } else if (changedFinalText.trim()) {
          handledWebsiteCommandRef.current = ''
        }

        const cleanedInterimText = removeAllWebsiteCommands(completeInterimText)
        const changedCleanedFinalText = removeAllWebsiteCommands(changedFinalText)

        if (!commandMatch && changedCleanedFinalText.trim()) {
          setAnnouncedText(`Recognized: ${changedCleanedFinalText}`)
        }

        if (changedCleanedFinalText) {
          sessionBaseTextRef.current = [
            sessionBaseTextRef.current,
            changedCleanedFinalText,
          ].filter(Boolean).join(' ')
        }

        const nextFinalText = sessionBaseTextRef.current

        updateText(nextFinalText)

        const commandInInterim = Boolean(findWebsiteCommand(completeInterimText))

        setInterimText(
          commandInInterim ? '' : cleanedInterimText.slice(0, MAX_TEXT_LENGTH),
        )

        if (commandMatch) {
          setStatus(
            readWebsitePermission()
              ? `Command detected: ${commandMatch.command.name}`
              : `Waiting for permission: ${commandMatch.command.name}`,
          )
        } else if (cleanedInterimText && !screenReaderMode) {
          setStatus(`Hearing: ${cleanedInterimText}`)
        } else if (cleanedInterimText && screenReaderMode) {
          setStatus('Listening — speech in progress')
        } else {
          setStatus('Listening — speak naturally')
        }
      }

      recognition.onerror = (event: SpeechRecognitionErrorType) => {
        if (!mountedRef.current || recognitionRef.current !== recognition) return

        if (startTimeoutRef.current) {
          clearTimeout(startTimeoutRef.current)
          startTimeoutRef.current = null
        }

        startingRef.current = false
        setStarting(false)

        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          shouldRestartRef.current = false
          if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current)
            silenceTimerRef.current = null
          }
          setError('Microphone permission denied. Allow microphone access in browser site settings, then try again.')
          setStatus('Microphone permission required')
          onAnnounce?.('Microphone permission denied.')
          return
        }

        if (event.error === 'audio-capture') {
          shouldRestartRef.current = false
          if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current)
            silenceTimerRef.current = null
          }
          setError('No microphone found or another app is using it.')
          setStatus('Microphone unavailable')
          onAnnounce?.('No microphone is available.')
          return
        }

        if (event.error === 'network') {
          shouldRestartRef.current = false
          if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current)
            silenceTimerRef.current = null
          }
          setError('Speech recognition reported a network error. Internet may be required.')
          onAnnounce?.('Speech recognition network error.')
          return
        }

        if (event.error === 'not-supported') {
          shouldRestartRef.current = false
          if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current)
            silenceTimerRef.current = null
          }
          setError('Speech recognition is not available on this device.')
          setStatus('Speech recognition unavailable')
          onAnnounce?.('Speech recognition is not available on this device.')
          return
        }

        if (event.error !== 'no-speech' && event.error !== 'aborted') {
          setError(`Speech recognition error: ${event.error}`)
        }
      }

      recognition.onend = () => {
        if (recognitionRef.current !== recognition) return

        if (startTimeoutRef.current) {
          clearTimeout(startTimeoutRef.current)
          startTimeoutRef.current = null
        }

        listeningRef.current = false
        startingRef.current = false
        setListening(false)
        setStarting(false)

        if (mountedRef.current && shouldRestartRef.current) {
          if (restartTimerRef.current) clearTimeout(restartTimerRef.current)

          restartTimerRef.current = setTimeout(() => {
            startRecognitionRef.current()
          }, RESTART_DELAY)
        }
      }

      recognition.start()

      startTimeoutRef.current = setTimeout(() => {
        if (!mountedRef.current || recognitionRef.current !== recognition) return
        if (!startingRef.current || listeningRef.current) return

        if (startTimeoutRef.current) {
          clearTimeout(startTimeoutRef.current)
          startTimeoutRef.current = null
        }

        startingRef.current = false
        shouldRestartRef.current = false
        recognitionRef.current = null
        setStarting(false)
        setListening(false)
        setError('Microphone did not start. Check browser permissions and try again.')
        setStatus('Microphone did not start')
        onAnnounce?.('The microphone did not start.')

        try {
          recognition.abort()
        } catch {
          // The browser may have already discarded the recognition session.
        }
      }, START_TIMEOUT_DELAY)
    } catch {
      if (startTimeoutRef.current) {
        clearTimeout(startTimeoutRef.current)
        startTimeoutRef.current = null
      }
      startingRef.current = false
      setStarting(false)
      setError('Could not start the microphone. Check browser microphone permissions.')
      setStatus('Microphone could not start')
      onAnnounce?.('The microphone could not be started.')
    }
  }, [onAnnounce, openWebsite, resetSilenceTimer, screenReaderMode, updateText])

  const stopRecognition = useCallback(() => {
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current)
      restartTimerRef.current = null
    }
    if (commandResetTimerRef.current) {
      clearTimeout(commandResetTimerRef.current)
      commandResetTimerRef.current = null
    }
    if (startTimeoutRef.current) {
      clearTimeout(startTimeoutRef.current)
      startTimeoutRef.current = null
    }
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current)
      silenceTimerRef.current = null
    }
    handledWebsiteCommandRef.current = ''
    recognitionFinalTextRef.current = ''
    processedFinalResultsRef.current.clear()

    const recognition = recognitionRef.current
    recognitionRef.current = null
    listeningRef.current = false
    startingRef.current = false
    setListening(false)
    setStarting(false)
    setInterimText('')

    if (recognition) {
      try {
        recognition.abort()
      } catch {
        try {
          recognition.stop()
        } catch {
          return
        }
      }
    }
  }, [])

  const toggleMicrophone = useCallback(() => {
    if (listeningRef.current || startingRef.current) {
      shouldRestartRef.current = false
      stopRecognition()
      setStatus('Microphone stopped')
      playSound(520, 100)
      onAnnounce?.('Microphone stopped.')
    } else {
      shouldRestartRef.current = true
      setStatus('Starting microphone...')
      playSound(880, 80)
      onAnnounce?.('Starting microphone.')
      startRecognition()
    }
  }, [onAnnounce, playSound, startRecognition, stopRecognition])

  useEffect(() => {
    if (!screenReaderMode) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.altKey || event.ctrlKey || event.metaKey) return
      if (event.key.toLowerCase() !== 'm') return
      if (document.querySelector('[aria-modal="true"]')) return

      event.preventDefault()
      toggleMicrophone()
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [screenReaderMode, toggleMicrophone])

  const changeLanguage = useCallback((value: string) => {
    const wasRunning = shouldRestartRef.current

    languageRef.current = value
    setLanguage(value)
    setInterimText('')
    stopRecognition()
    onAnnounce?.(`Recognition language changed to ${value}.`)

    if (wasRunning) {
      shouldRestartRef.current = true
      restartTimerRef.current = setTimeout(() => {
        startRecognitionRef.current()
      }, RESTART_DELAY)
    }
  }, [onAnnounce, stopRecognition])

  const clearText = useCallback(() => {
    updateText('')
    sessionBaseTextRef.current = ''
    recognitionFinalTextRef.current = ''
    processedFinalResultsRef.current.clear()
    setInterimText('')
    setAnnouncedText('')
    setStatus(listeningRef.current ? 'Listening — speak naturally' : 'Microphone stopped')
  }, [updateText])

  const displayedText = `${voiceText}${interimText ? `${voiceText ? ' ' : ''}${interimText}` : ''}`.slice(0, MAX_TEXT_LENGTH)
  const micActive = listening || starting
  const statusIcon = listening ? '🎙️' : starting ? '⏳' : '🔇'
  const statusLabel = listening ? 'Microphone active' : starting ? 'Starting' : 'Microphone stopped'

  const useRecognizedText = useCallback(() => {
    if (!displayedText.trim()) return

    onUseText?.(displayedText)
    updateText('')
    sessionBaseTextRef.current = ''
    recognitionFinalTextRef.current = ''
    processedFinalResultsRef.current.clear()
    setInterimText('')
    setAnnouncedText('')
    setStatus('Text sent to the speech panel.')
  }, [displayedText, onUseText, updateText])

  const resetWebsitePermission = useCallback(() => {
    try {
      localStorage.removeItem(WEBSITE_PERMISSION_KEY)
    } catch {
      setError('Could not reset website permission in browser storage.')
    }

    setWebsitePermission(false)
    setPendingWebsiteCommand(null)
    setStatus('Website permission reset. Confirmation will be required again.')
    onAnnounce?.('Website permission reset.')
  }, [onAnnounce])

  useEffect(() => {
    mountedRef.current = true
    startRecognitionRef.current = startRecognition
    shouldRestartRef.current = true

    return () => {
      mountedRef.current = false
      shouldRestartRef.current = false

      if (restartTimerRef.current) clearTimeout(restartTimerRef.current)
      if (commandResetTimerRef.current) clearTimeout(commandResetTimerRef.current)
      if (startTimeoutRef.current) clearTimeout(startTimeoutRef.current)

      stopRecognition()

      if (audioContextRef.current) {
        void audioContextRef.current.close()
        audioContextRef.current = null
      }
    }
  }, [startRecognition, stopRecognition])

  return (
    <section className="voice-controls" aria-label="Voice recognition">
      <div className="voice-controls-header">
        <label htmlFor="voice-language">Recognition language</label>
        <select
          id="voice-language"
          value={language}
          onChange={event => changeLanguage(event.target.value)}
        >
          <option value="en-GB">English (UK)</option>
          <option value="en-US">English (US)</option>
          <option value="hi-IN">Hindi</option>
          <option value="pa-IN">Punjabi</option>
          <option value="es-ES">Spanish</option>
          <option value="fr-FR">French</option>
          <option value="de-DE">German</option>
          <option value="ja-JP">Japanese</option>
        </select>
      </div>

      <div className="voice-controls-actions">
        <button
          type="button"
          onClick={toggleMicrophone}
          aria-pressed={micActive}
          aria-describedby={error ? 'mic-status mic-error' : 'mic-status'}
          aria-keyshortcuts={screenReaderMode ? 'Alt+M' : undefined}
        >
          {micActive ? 'Stop Microphone' : 'Start Microphone'}
        </button>
      </div>

      {screenReaderMode && (
        <p className="shortcut-hint">Alt+M starts or stops the microphone.</p>
      )}

      <p id="mic-status" role="status" aria-live="polite" aria-atomic="true">
        <span aria-hidden="true">{statusIcon}</span> {statusLabel} · {status}
        {announcedText && <> · {announcedText}</>}
      </p>

      {error && <p id="mic-error" role="alert">{error}</p>}

      <div className="website-permission-settings">
        <p>
          Website access: <strong>{websitePermission ? 'Allowed' : 'Confirmation required'}</strong>
        </p>
        {websitePermission && (
          <button type="button" onClick={resetWebsitePermission}>
            Reset Website Permission
          </button>
        )}
      </div>

      <p id="recognized-help" className="sr-only">
        Recognized speech appears here as you speak. Use this text sends it to the Text to Speech panel.
      </p>
      <textarea
        value={displayedText}
        onChange={event => {
          sessionBaseTextRef.current = event.target.value
          updateText(event.target.value)
        }}
        placeholder="Speak naturally or say “Open WhatsApp”..."
        aria-label="Recognized speech"
        aria-describedby="recognized-help"
        rows={5}
        maxLength={MAX_TEXT_LENGTH}
      />

      <div className="voice-controls-actions">
        <button
          type="button"
          onClick={useRecognizedText}
          disabled={!displayedText.trim()}
        >
          Use this text
        </button>

        <button
          type="button"
          onClick={clearText}
          disabled={!voiceText && !interimText}
        >
          Clear text
        </button>
      </div>

      {pendingWebsiteCommand && (
        <div
          role="presentation"
          onClick={event => {
            if (event.target === event.currentTarget) denyWebsiteOpen()
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            background: 'rgba(0, 0, 0, 0.6)',
          }}
        >
          <div
            ref={dialogRef}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="website-permission-title"
            aria-describedby="website-permission-description website-permission-instructions"
            tabIndex={-1}
            style={{
              width: '100%',
              maxWidth: '380px',
              boxSizing: 'border-box',
              padding: '24px',
              borderRadius: '16px',
              background: 'var(--card-bg, #ffffff)',
              color: 'var(--text-color, #222222)',
              boxShadow: '0 12px 40px rgba(0, 0, 0, 0.3)',
            }}
          >
            <h2 id="website-permission-title" style={{ marginTop: 0 }}>
              Website Permission <span aria-hidden="true">🔐</span>
            </h2>
            <p id="website-permission-description" style={{ lineHeight: 1.6, overflowWrap: 'anywhere' }}>
              Allow VoiceMate to open <strong>{pendingWebsiteCommand.name}</strong>?
            </p>
            <p id="website-permission-instructions" style={{ fontSize: '14px', lineHeight: 1.5 }}>
              On mobile, this may open the app if it is installed; otherwise its website opens. If you allow, future voice commands will open automatically. You can reset this permission in VoiceMate. Press Escape, or choose Deny, to cancel.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: '12px', marginTop: '24px' }}>
              <button
                ref={denyButtonRef}
                type="button"
                onClick={denyWebsiteOpen}
                style={{
                  minHeight: '44px',
                  padding: '10px 18px',
                  border: 0,
                  borderRadius: '8px',
                  cursor: 'pointer',
                }}
              >
                Deny
              </button>
              <button
                type="button"
                onClick={confirmWebsiteOpen}
                style={{
                  minHeight: '44px',
                  padding: '10px 18px',
                  border: 0,
                  borderRadius: '8px',
                  background: '#2563eb',
                  color: '#ffffff',
                  cursor: 'pointer',
                }}
              >
                Allow
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default VoiceControls
