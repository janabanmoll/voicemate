import { useEffect } from 'react'

export type AccessibilityPreferences = {
  largeText: boolean
  highContrast: boolean
  voiceGuidance: boolean
  reduceMotion: boolean
  screenReaderMode: boolean
  builtInReader: boolean
}

type AccessibilitySettingsProps = {
  preferences: AccessibilityPreferences
  onChange: (preferences: AccessibilityPreferences) => void
}

function AccessibilitySettings({
  preferences,
  onChange,
}: AccessibilitySettingsProps) {
  const updatePreference = (
    key: keyof AccessibilityPreferences,
    value: boolean,
  ) => {
    onChange({ ...preferences, [key]: value })
  }

  useEffect(() => {
    document.documentElement.classList.toggle('large-text', preferences.largeText)
    document.documentElement.classList.toggle('high-contrast', preferences.highContrast)
    document.documentElement.classList.toggle('reduce-motion', preferences.reduceMotion)

    return () => {
      document.documentElement.classList.remove(
        'large-text',
        'high-contrast',
        'reduce-motion',
      )
    }
  }, [preferences.largeText, preferences.highContrast, preferences.reduceMotion])

  const settings: {
    key: keyof AccessibilityPreferences
    title: string
    description: string
  }[] = [
    {
      key: 'largeText',
      title: 'Large text',
      description: 'Increase text size throughout the app.',
    },
    {
      key: 'highContrast',
      title: 'High contrast',
      description: 'Use stronger contrast to help low-vision users.',
    },
    {
      key: 'voiceGuidance',
      title: 'Voice guidance',
      description: 'Speak important status messages and confirmations. Turn this off if you use a screen reader to avoid hearing messages twice.',
    },
    {
      key: 'reduceMotion',
      title: 'Reduce motion',
      description: 'Reduce animated transitions and movement.',
    },
    {
      key: 'screenReaderMode',
      title: 'Screen reader mode',
      description: 'Optimize for external screen readers: silence voice guidance, reduce status chatter, and enable Alt+M, Alt+R and Alt+S shortcuts.',
    },
    {
      key: 'builtInReader',
      title: 'Built-in screen reader',
      description: 'Read the focused control and app messages aloud using the browser voice. Turn this off if you use NVDA, JAWS or VoiceOver.',
    },
  ]

  return (
    <section
      id="accessibility-settings"
      className="panel accessibility-panel"
      aria-labelledby="accessibility-heading"
      tabIndex={-1}
    >
      <h2 id="accessibility-heading">Accessibility Settings</h2>

      <p>
        Customize VoiceMate to make it easier to use. These settings are saved
        on this device and can also help users with low vision.
      </p>

      {settings.map(setting => {
        const guidanceLocked =
          setting.key === 'voiceGuidance' &&
          (preferences.screenReaderMode || preferences.builtInReader)
        const description = guidanceLocked
          ? 'A reader is active, so voice guidance stays off to avoid speaking messages twice.'
          : setting.description

        return (
          <div className="accessibility-setting" key={setting.key}>
            <div>
              <label htmlFor={`setting-${setting.key}`}>
                {setting.title}
              </label>
              <p id={`setting-${setting.key}-description`}>{description}</p>
            </div>

            <input
              id={`setting-${setting.key}`}
              type="checkbox"
              aria-describedby={`setting-${setting.key}-description`}
              checked={preferences[setting.key]}
              disabled={guidanceLocked}
              onChange={event => updatePreference(setting.key, event.target.checked)}
            />
          </div>
        )
      })}

      {(preferences.screenReaderMode || preferences.builtInReader) && (
        <div className="shortcut-hint" role="note">
          <strong>Keyboard shortcuts:</strong> Alt+M starts or stops the microphone, Alt+R reads the text aloud, and Alt+S stops speaking.
          {preferences.builtInReader && (
            <> Built-in reader: Alt+Shift+Up/Down moves between controls, Alt+Shift+Space repeats the current item, Alt+Shift+H reads headings, Alt+Shift+S stops speech, and Alt+Shift+R toggles the reader.</>
          )}
        </div>
      )}
    </section>
  )
}

export default AccessibilitySettings
