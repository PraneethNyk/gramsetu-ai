# GramSetu · APK 5.0 test clips

**30 December 2026** · [Web release 10c39b1428](https://github.com/PraneethNyk/gramsetu-ai/commit/10c39b14287a495537e6620434702aca2991852e4162f29eb44410eb0094ee52) · [Signed APKs and user guide](../README.md)

These Android apps open their role in the browser. The signed launchers are unchanged. Reopen the app or refresh an existing tab to load the updated interface.

## Android phone emulator

[First Android run](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52723639973) · [Second run with practice](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52724444883)

Android 15, API 35, Pixel 2 profile, 720 × 1280 screen recordings. Clip 01 is from the first run. Clips 02, 03, 07 and 08 are from the second run. Select a title to open the MP4.

| Recording | What to look for |
| --- | --- |
| [01 · Customer](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/Test-Clips/01-Customer.mp4) | The signed Customer APK opens the locality screen with Wanaparthy available. |
| [02 · Provider](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/Test-Clips/02-Provider.mp4) | The Provider APK opens the provider sign-in page on the shared login origin. |
| [03 · Admin](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/Test-Clips/03-Admin.mp4) | The Admin APK hands off to the admin site and opens its sign-in form. |
| [07 · Wanaparthy practice](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/Test-Clips/07-Android-practice.mp4) | The test opens the practice page in the Customer app. It requests a ₹300 quote for two hours of house help, confirms and cancels. The page made zero marketplace API calls. |
| [08 · Cold start with interrupted connectivity](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/Test-Clips/08-Cold-start.mp4) | On the second emulator start, Chrome briefly showed “No internet”. The browser recovered without a manual reload. See the [connected screen after recording](08-Connected.png) and the start of clip 07. |

The runner checks SHA-256, Android signing, package identity, version, installed APK bytes and the launch intent for all three apps on one emulator. It checks the URL and connected interface and switches the page through Telugu, Hindi and English. The recordings are signed out. The first 1.9 seconds of Chrome startup were trimmed from the Customer recording. On the cold emulator, language changes first appear in the title bar while the page draws. No account was accessed and no reservation was submitted on the live site.

## Customer and provider working together

[Two-browser and Selenium test run](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52722966800) · Chrome at 390 × 810 for the clips, with separate 360 × 740 Selenium booking tests.

These recordings use the same web code the APKs open. They show two isolated browser sessions with synthetic accounts and a disposable PostgreSQL database. They were captured separately from the Android emulator to keep real bookings and providers out of the test.

| Recording | What the test checks |
| --- | --- |
| [04 · Approve a worker](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/Test-Clips/04-Team-approval.mp4) | One provider accepts tractor ploughing and farm workers for ₹1,500. Only the ₹500 worker job gets a named substitute. The customer approves before departure. |
| [05 · Listen to the ring](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/Test-Clips/05-Internet-call.mp4) | Turn up media volume. The customer calls, the provider rings, both sides connect, the customer mutes and ends the call. The audio track contains the provider alert only. |
| [06 · Inspect and confirm](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/Test-Clips/06-Work-completion.mp4) | The test clock advances over an hour. A customer checks the work and displays a disposable code. A wrong entry fails. Both roles show the same duration after successful verification. No money moves. |

The test measures the ring at the Web Audio output and verifies incoming WebRTC audio packets in both sessions with simulated microphones. It also checks silence, decline, a reload, and that the tractor line did not acquire the worker. The server tests cover code expiry, withdrawal, five incorrect attempts, dispute and replay. Only share the in-app code for the work you inspected. Never share a banking OTP.

Open both apps and tap once to enable sound. The provider can use **Account → Turn on and test sound**. Closed or suspended browsers and restrictive networks can prevent internet calls. These tests do not certify physical speakers, lock-screen notifications, carrier networks or calls between two physical devices.

## Other checks

- The [download check](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52724569136) verified the three signatures, launcher destinations, checksums, tests and packaged source. The [live Selenium check](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52724569172) reached the 07:00 Wanaparthy tractor and crew review at ₹1,500 and the real Google account screen for Provider. It stopped before sign-in or order submission.
- The calendar was checked at widths of 320, 360, 412, 768 and 1,200 pixels, in three languages, at both text sizes. All eight dates fit without horizontal scrolling.
- [15 live Sarvam requests](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52719804479) returned HTTP 200. Fourteen content checks passed. An electrician request with no date produced an invented day. The server now suppresses unsupported dates. A [16th targeted live request](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52720200805) passed. See [test details](../../ops/VERIFICATION.md).
- To recreate clips 04–06, run [the isolated browser test](../../web-test/field-ui.cjs) with `GS_CLIPS` set to an empty directory. Run `python3 render_clips.py DIRECTORY` with FFmpeg and DejaVu Sans installed. The script aligns captured frames and ringtone audio by time. Use test fixtures only. The Android [workflow](../../.github/workflows/role-emulator.yml) uses Android screen recording for clips 01–03, 07 and 08. The published emulator videos use H.264 at 20 frames per second.
