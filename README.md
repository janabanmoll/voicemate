# VoiceMate

An accessible voice assistant built with React, TypeScript, Vite and Capacitor. VoiceMate turns speech into text, reads text aloud, and can open common websites from spoken commands. It runs in a browser and can be packaged as a native Android app.

## Features

- **Voice to text** using browser speech recognition on the web and Android's native speech recognizer in the Android app, with interim results and automatic stop after 5 seconds of silence.
- **Text to speech** using the browser Speech Synthesis API, with per-language voice selection, adjustable speed, pitch and volume, plus copy, paste, download and clear actions.
- **Voice commands** such as “open YouTube”, “open Google Maps” or “open WhatsApp”, with an explicit one-time permission dialog and a reset control.
- **Accessibility settings** for large text, high contrast, reduced motion and spoken status guidance. Preferences are saved in `localStorage`.
- **Installable PWA** with a web app manifest, service worker and offline-capable production build.
- **Android app** packaged with Capacitor, using native microphone permission and speech recognition.
- Keyboard and screen-reader support, including a skip link, labelled controls, focus management in the permission dialog, and polite live status messages.
- Spoken recognition results and a Voice guidance toggle that can be disabled when using a screen reader, preventing duplicate announcements.
- **Screen reader mode**: silences duplicate spoken guidance, reduces interim status chatter, disables the conflicting Voice guidance toggle, and enables `Alt+M` (microphone), `Alt+R` (read aloud) and `Alt+S` (stop speaking) shortcuts. The choice is saved on the device.
- **Built-in screen reader**: reads the focused control, headings and app messages aloud using the browser voice, with keyboard navigation and a visible control bar. It is enabled in Blind mode and can be turned off in Accessibility Settings when using NVDA, JAWS or VoiceOver.

## Requirements

- A recent Chrome or Edge browser for web speech recognition.
- A working microphone and microphone permission for voice input.
- Internet access may be required by the browser's speech recognition service.
- HTTPS or `localhost` for clipboard and service worker features.

## Android

Install Android Studio with the Android SDK and a supported JDK. Then build and open the Android project:

```bash
npm install
npm run android:sync
npm run android:open
```

In Android Studio, connect an Android device or start an emulator, then run the `app` configuration. VoiceMate requests microphone access when you start speech recognition. Android speech recognition availability and language support depend on the device's installed recognition service.

After changing web code or dependencies, run `npm run android:sync` again before launching the Android app.

## Development

```bash
npm install
npm run dev
```

Open the URL printed by Vite (normally `http://localhost:5173`).

## Quality checks

```bash
npm run typecheck
npm run lint
npm run build
npm run preview
```

`npm run build` writes the production app to `dist/`. `npm run preview` serves that build locally so the PWA and service worker can be verified.

## Browser permissions

VoiceMate asks for microphone access only when you press **Start Microphone**. Website commands ask for confirmation the first time and store that choice under `voicemate-website-permission`; use **Reset Website Permission** to revoke it. Accessibility and speech settings are stored under `voicemate-preferences` and `voicemate-speech-settings`.

## Two modes

On first launch, VoiceMate asks you to choose between two sub-apps:

- **Standard mode** — the full visual layout with voice guidance and the three panels.
- **Blind mode** — a screen-reader-first layout with the built-in screen reader on, quieter announcements, forced Screen reader mode, and keyboard shortcuts.

The choice is saved in `localStorage` under `voicemate-mode`. Use the **Switch to Blind mode** / **Switch to Standard mode** button in the header to change it later. Other preferences are shared between both modes.

## Using VoiceMate with a screen reader

Choose **Blind mode** on first launch, or turn on **Screen reader mode** and/or **Built-in screen reader** in Accessibility Settings. Screen reader mode keeps VoiceMate from speaking status messages twice, announces final recognition results through a polite live region, and reduces interim “Hearing…” chatter. These shortcuts are available whenever an assistive mode is active:

- `Alt+M` — start or stop the microphone
- `Alt+R` — read the Text to Speech text aloud
- `Alt+S` — stop speaking

Blind mode also adds a real `h1`, a labelled main landmark, quick-jump links to each panel, and an in-app **Screen reader instructions** panel covering the built-in reader, NVDA, JAWS and VoiceOver. VoiceMate uses native buttons, links, headings, checkboxes, selects and textareas instead of custom widgets, so external screen-reader browse/focus modes work as expected.

## Built-in screen reader

When **Built-in screen reader** is on, VoiceMate speaks the name, role and state of whatever control has focus. It also reads headings and app status messages using the browser's installed voice and your saved speed, pitch and volume settings. No NVDA, JAWS or VoiceOver installation is required.

Use the **Built-in screen reader controls** bar, or these keyboard shortcuts:

- `Alt+Shift+Down` / `Alt+Shift+Up` — move to the next or previous control
- `Alt+Shift+Space` — repeat the current item
- `Alt+Shift+H` — hear the headings list
- `Alt+Shift+S` — stop speech
- `Alt+Shift+R` — switch the built-in reader on or off

If you use NVDA, JAWS or VoiceOver, turn the built-in reader off so messages are not spoken twice. VoiceMate cannot reliably detect external screen readers from a webpage, so the choice is left to the user.

The permission dialog is an `alertdialog`: focus moves to **Deny**, Tab stays inside the dialog, Escape denies, and focus returns to the microphone button afterward. The skip link moves focus to the main landmark, and all quick-jump targets are focusable regions with headings.

## Notes

Speech recognition and available voices depend on the browser and operating system. If a selected language has no installed voice, VoiceMate reports this instead of silently reading in another language.
