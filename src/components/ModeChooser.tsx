import { useEffect, useRef } from 'react'

export type AppMode = 'standard' | 'blind'

type ModeChooserProps = {
  onSelect: (mode: AppMode) => void
}

function ModeChooser({ onSelect }: ModeChooserProps) {
  const standardRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    standardRef.current?.focus()
  }, [])

  return (
    <main className="mode-chooser" aria-labelledby="mode-title">
      <section className="chooser-panel">
        <span className="eyebrow">WELCOME TO VOICEMATE</span>
        <h1 id="mode-title">Choose how VoiceMate works for you</h1>

        <p className="sr-only">
          Press Tab to move between the two options, then press Enter or Space to choose.
          You can change modes later from the header.
        </p>

        <p className="chooser-intro">
          Pick the experience that fits you best. You can switch modes at any time.
        </p>

        <div className="mode-options" role="group" aria-labelledby="mode-title">
          <button
            ref={standardRef}
            type="button"
            className="mode-option"
            onClick={() => onSelect('standard')}
            aria-describedby="standard-mode-description"
          >
            <span className="mode-icon" aria-hidden="true">👁️</span>
            <strong>Standard mode</strong>
            <span id="standard-mode-description">
              Full visual layout with voice guidance, text-to-speech, and accessibility settings.
            </span>
          </button>

          <button
            type="button"
            className="mode-option"
            onClick={() => onSelect('blind')}
            aria-describedby="blind-mode-description"
          >
            <span className="mode-icon" aria-hidden="true">🦮</span>
            <strong>Blind mode</strong>
            <span id="blind-mode-description">
              Screen-reader-first layout with a built-in reader, quieter announcements and Alt+M, Alt+R, Alt+S shortcuts.
            </span>
          </button>
        </div>
      </section>
    </main>
  )
}

export default ModeChooser
