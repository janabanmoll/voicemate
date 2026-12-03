import type { PluginListenerHandle } from '@capacitor/core'
import { SpeechRecognition as CapacitorSpeechRecognition } from '@capacitor-community/speech-recognition'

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

export class AndroidSpeechRecognition {
  lang = 'en-US'
  continuous = true
  interimResults = true
  maxAlternatives = 1
  onstart: (() => void) | null = null
  onresult: ((event: SpeechRecognitionEventType) => void) | null = null
  onerror: ((event: SpeechRecognitionErrorType) => void) | null = null
  onend: (() => void) | null = null

  private listeners: PluginListenerHandle[] = []
  private partialText = ''
  private finishTimer: ReturnType<typeof setTimeout> | null = null
  private stopped = false
  private ended = false

  start() {
    this.stopped = false
    this.ended = false
    void this.begin()
  }

  stop() {
    this.abort()
  }

  abort() {
    this.stopped = true
    if (this.finishTimer) clearTimeout(this.finishTimer)
    // The native plugin can reject when stop is called after recognition already ended.
    void CapacitorSpeechRecognition.stop().catch(() => undefined)
    void this.removeListeners()
  }

  commitPending() {
    if (!this.partialText) return
    this.emitResult(this.partialText, true)
    this.partialText = ''
  }

  private async begin() {
    try {
      const { available } = await CapacitorSpeechRecognition.available()
      if (!available) throw new Error('Speech recognition is unavailable on this device.')

      let permissions = await CapacitorSpeechRecognition.checkPermissions()
      if (permissions.speechRecognition !== 'granted') {
        permissions = await CapacitorSpeechRecognition.requestPermissions()
      }
      if (permissions.speechRecognition !== 'granted') {
        throw new Error('Microphone permission was denied.')
      }
      if (this.stopped) return

      this.listeners.push(
        await CapacitorSpeechRecognition.addListener('partialResults', ({ matches }) => {
          if (this.stopped || this.ended) return
          const transcript = matches[0]?.trim()
          if (!transcript) return

          this.partialText = transcript
          if (this.finishTimer) {
            clearTimeout(this.finishTimer)
            this.finishTimer = setTimeout(() => this.finishUtterance(), 180)
          }
          this.emitResult(transcript, false)
        }),
      )
      if (this.stopped) {
        await this.removeListeners()
        return
      }

      this.listeners.push(
        await CapacitorSpeechRecognition.addListener('listeningState', ({ status }) => {
          if (status !== 'stopped' || this.stopped || this.ended) return
          if (this.finishTimer) clearTimeout(this.finishTimer)
          this.finishTimer = setTimeout(() => this.finishUtterance(), 180)
        }),
      )
      if (this.stopped) {
        await this.removeListeners()
        return
      }

      if (this.stopped) return
      await CapacitorSpeechRecognition.start({
        language: this.lang,
        maxResults: this.maxAlternatives,
        partialResults: true,
        popup: false,
      })

      if (!this.stopped) this.onstart?.()
    } catch (error) {
      if (this.stopped) return
      this.onerror?.({ error: this.mapError(error) })
      this.finishUtterance()
    }
  }

  private finishUtterance() {
    if (this.stopped || this.ended) return
    this.ended = true

    if (this.finishTimer) {
      clearTimeout(this.finishTimer)
      this.finishTimer = null
    }

    this.commitPending()
    this.onend?.()
    void this.removeListeners()
  }

  private emitResult(transcript: string, isFinal: boolean) {
    this.onresult?.({
      resultIndex: 0,
      results: [{ isFinal, 0: { transcript } }],
    })
  }

  private mapError(error: unknown) {
    const message = error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
        ? String(error.message)
        : String(error)
    if (/permission|denied/i.test(message)) return 'not-allowed'
    if (/unavailable|not available/i.test(message)) return 'not-supported'
    if (/network/i.test(message)) return 'network'
    if (/audio/i.test(message)) return 'audio-capture'
    if (/no match|no speech|timeout/i.test(message)) return 'no-speech'
    return 'service-not-allowed'
  }

  private async removeListeners() {
    const listeners = this.listeners.splice(0)
    await Promise.all(listeners.map(listener => listener.remove()))
  }
}
