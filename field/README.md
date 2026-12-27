# GramSetu AI on a shared phone

[Download the Android test app](https://github.com/PraneethNyk/gramsetu-ai/raw/refs/heads/main/field/GramSetu-AI.apk) · [Save the standalone web app](https://github.com/PraneethNyk/gramsetu-ai/raw/refs/heads/main/index.html) · [Audio generation run](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52146869759)

On Android 8 or newer with a current System WebView, open the downloaded APK and choose Install. If your phone blocks the package, use the web file in Chrome. The APK is a self-signed test build. It requests zero Android permissions. Both options open to Telugu, Hindi and English. Return to the language screen with **Start over** or reload the web page.

## What the resident controls

Choose tractor hire, harvesting, a worker group or a school uniform tailor. Set the quantity and a morning slot, then review a fictional provider and price. Confirm or edit. After acceptance, try a provider cancellation. The previous terms stay visible and the alternative needs a fresh decision. Declining leaves no active booking. Where the replacement group is too small, the app reports this instead of shrinking the request.

The offline client keeps one practice request in memory. Closing, refreshing or resetting it clears the exercise. It does not record the tester, dispatch work, collect contact details or send payments. All providers, times and prices are illustrative.

## Build and verify

1. Start with the [root web file](../index.html). This is the complete offline app. Editing the CSS or JavaScript does not require a frontend build. Static hosting serves this single file. The Python server is a separate mode.
2. For reproducible logic checks, install Node 24, then run the following from the repository root.

```sh
npm install --prefix /tmp/gramsetu-check jsdom@31.3.0
NODE_PATH=/tmp/gramsetu-check/node_modules node field/test-field.cjs
```

3. Build the APK with a Linux shell, JDK 17, Android SDK Platform 35, Build Tools 35.0.0, Inkscape, OpenSSL and zip. Set ANDROID_HOME. The wrapper loads the bundled page, blocks network loads, disables file and content access and adds Android Back handling. The script verifies the signature, alignment and embedded page. For a runtime-only JDK, an Eclipse compiler JAR can be supplied via ECJ_JAR.

```sh
bash field/build-apk.sh /tmp/GramSetu-local.apk
```

4. The build uses a new short-lived signing workspace. Each rebuild has a different test signer. Uninstall an older practice build before installing a locally rebuilt variant. For a production app, use a managed release key and approved distribution.
5. To regenerate speech, manually run **Prepare offline Sarvam prompts** on trusted main. This consumes Sarvam credits using the existing server-side secret. Download and extract its field-audio artifact. Review the texts before changing any spoken rates. Run the following and repeat the checks and APK build.

```sh
python field/refresh_prompts.py /path/to/extracted/clips
```

## How speech stays accurate

[Bulbul v4 Flash](../.github/workflows/field-audio.yml) synthesized four fixed prompts per language. Each entry in [the transcripts](transcripts.json) lists the service menu, first offer, replacement and generic review in order. The matching tractor case is for 3 acres, 7 AM and ₹3,600. Latha replaces Ravi at 7:30 AM for ₹3,750. The audio omits a calendar date. The selected date is shown on screen. For any other time, quantity or service, a general voice reminder accompanies the exact visual price. The APK never uploads audio or requests an API key.

The [FastAPI version](../README.md) additionally supports networked speech recognition, extraction, generated readback and transactional SQLite reservations. Only that version exercises the backend. The offline exercise uses the same sample rates and capacity limits with no shared inventory.

## Observe a first use

Ask an adult who has never seen the app for permission to record and share their screen or hands. Use the phone's recorder separately. Start at the language choices, hand over the phone and stay silent. Let them decide what to do. Save only the approved clip and keep it out of this public repository. Document the first hesitation, the exact amount of help and one design change after the session.

The automated checks cover UI logic. They provide no participant feedback or evidence of usability.
