# GramSetu Village 2.1

**A changed price needs a new decision.** A resident can practise hiring a tractor, hear the quoted price, and decide again when the original provider withdraws. The project also lets people explore local work and prepare for a visit to a public office. All names, prices and jobs in the app are examples.

[Android APK](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/village/GramSetu-Village.apk) · [Standalone web file](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/village/index.html) · [Source and APK](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/village/GramSetu-Village.zip) · [Android runs](https://github.com/PraneethNyk/gramsetu-ai/actions/workflows/village-check.yml)

## Open on a phone

On Android 8 or newer with a current WebView, open the APK from Downloads. The app appears as **GramSetu 2.1**. This test build has a separate package ID, so the old app and its data can stay on your phone. You can also extract the ZIP and open **index.html** in a browser. No account is needed. If your phone blocks installation, use the HTML version.

1. Choose తెలుగు, हिन्दी or English. Start in Wanaparthy or change the area to Gopalpet or Pebbair.
2. Select Tractor, three acres, tomorrow, 7 AM. Review the total, listen and confirm the sample booking.
3. Select **Try a provider cancellation**. Ravi's original ₹3,600 quote is cancelled. Latha offers ₹3,750 at 7:30 AM. The app shows the extra ₹150 and 30 minutes. Open **My requests**, then reopen the pending offer. Both terms remain visible until you accept or decline.
4. Try a work completion and rating or save a problem. In **Find work**, choose a skill, change availability, accept or skip a sample job, and record completion. Jobs on this screen are independent of resident bookings.
5. Open **Guidance**. Choose a checklist for farm advice, study, government jobs, pension, banking or certificates. Tick a step, save the list and reopen it in **My requests**. No office is contacted.
6. Before handing over a shared phone, open **My requests**, select **Clear local activity** and confirm. **Start over** alone keeps history. If a storage warning appears, check that history is empty after reopening.

Version 2.1 makes pending terms visible on the list after restart. It flags storage failure and rejects several invalid quantities and mixed requests before review. Manual checks still matter. A partly understood request can use sample defaults.

## Where speech comes from

[This authenticated Sarvam run](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52146869759) made 12 Bulbul v4 Flash recordings from synthetic examples. The three-acre 7 AM tractor case and its replacement have exact spoken totals. Other offers play a general review reminder and display the actual price. The four-service voice menu covers the first four tiles. The Android speech provider handles optional dictation and dynamic readback. It may need a network. Avoid personal details. The HTML file supports typed requests and stored audio.

The app uses local device storage when available. There is no live API key, provider dispatch, identity check, government application, banking transaction or payment. The independent [Python demo](https://github.com/PraneethNyk/gramsetu-ai#try-the-full-server-demo) supports four categories with optional server-side Sarvam calls.

## Rebuild and verify

Run these commands from the extracted Village directory. Use Python 3, Node 24 and jsdom 31.3.0. The source template, icon and MP3 files are included. A clean render must match the stored index checksum.

```sh
python3 render.py
sha256sum --check SHA256SUMS
cmp index.html <(unzip -p GramSetu-Village.apk assets/index.html)
npm install --ignore-scripts --prefix /tmp/gramsetu-check jsdom@31.3.0
export NODE_PATH=/tmp/gramsetu-check/node_modules
node field/test-field.cjs
node field/test-village.cjs
```

For a new Android test APK, use Linux, Bash, a full JDK 17+, Android SDK Platform 35, Android Build Tools 35.0.0, Inkscape, OpenSSL, zip and unzip. Set ANDROID_HOME to your SDK root and run the following command.

```sh
bash field/build-apk.sh /tmp/GramSetu-Village.apk
```

The build script creates a temporary signing key. A new build cannot update a package with a different signing key. Use an isolated test device for development. The provided APK and HTML share the same page. The included test results cover 22 baseline and 66 additional simulated UI checks. The separate server suite mocks Sarvam. For device evidence consult the linked Android workflow for the specific release commit.
