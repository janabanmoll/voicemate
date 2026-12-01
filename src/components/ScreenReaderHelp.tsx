function ScreenReaderHelp() {
  return (
    <details className="sr-help">
      <summary>Built-in screen reader and instructions for NVDA, JAWS and VoiceOver</summary>

      <div className="sr-help-content">
        <section aria-labelledby="sr-help-builtin">
          <h2 id="sr-help-builtin">Built-in screen reader</h2>
          <ul>
            <li>Press <kbd>Alt + Shift + Down Arrow</kbd> or <kbd>Alt + Shift + Up Arrow</kbd> to move between controls. The focused control is read aloud automatically.</li>
            <li>Press <kbd>Alt + Shift + Space</kbd> to repeat the current item, or <kbd>Alt + Shift + H</kbd> to hear the headings list.</li>
            <li>Press <kbd>Alt + Shift + S</kbd> to stop speech, and <kbd>Alt + Shift + R</kbd> to switch the built-in reader on or off.</li>
            <li>Turn the built-in reader off in Accessibility Settings if you use NVDA, JAWS or VoiceOver so messages are not spoken twice.</li>
          </ul>
        </section>

        <section aria-labelledby="sr-help-nvda">
          <h2 id="sr-help-nvda">NVDA</h2>
          <ul>
            <li>Press <kbd>Insert + 7</kbd> for the headings list, or <kbd>H</kbd> to jump by heading.</li>
            <li>Press <kbd>Insert + F7</kbd> for the elements list, then choose buttons or form fields.</li>
            <li>Use <kbd>Tab</kbd> and <kbd>Shift + Tab</kbd> for controls. Press <kbd>Enter</kbd> or <kbd>Space</kbd> to activate a button.</li>
            <li>If a form field does not type normally, press <kbd>Insert + Space</kbd> to switch between browse and focus mode.</li>
          </ul>
        </section>

        <section aria-labelledby="sr-help-jaws">
          <h2 id="sr-help-jaws">JAWS</h2>
          <ul>
            <li>Press <kbd>Insert + F6</kbd> for the headings list and <kbd>Insert + F5</kbd> for form fields.</li>
            <li>Use the virtual cursor with <kbd>Up</kbd> and <kbd>Down</kbd> arrows, and <kbd>Enter</kbd> to activate links or buttons.</li>
            <li>JAWS usually enters forms mode automatically in edit fields. Press <kbd>Insert + Z</kbd> if you need to toggle the virtual cursor.</li>
          </ul>
        </section>

        <section aria-labelledby="sr-help-voiceover">
          <h2 id="sr-help-voiceover">VoiceOver</h2>
          <ul>
            <li>On macOS, press <kbd>VO + U</kbd> to open the rotor and navigate headings or links.</li>
            <li>Use <kbd>Tab</kbd> to move between controls in Safari, then <kbd>VO + Space</kbd> to activate a button.</li>
            <li>On iPhone or iPad, swipe left or right to move through controls and double-tap to activate.</li>
          </ul>
        </section>

        <p>
          VoiceMate uses native buttons, links, headings and form controls. The microphone,
          permission dialog and status messages are exposed to screen readers automatically.
          The built-in reader uses the voice installed in your browser and follows your saved
          speech speed, pitch and volume settings.
        </p>
      </div>
    </details>
  )
}

export default ScreenReaderHelp
