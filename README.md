# GramSetu AI

**Choose the village where the work needs to happen. Book for yourself or a family member. Pay once the work is complete.**

## Three-app test release

[**Download all three APKs, source and tests**](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/GramSetu-Full-Pilot.zip) · [Start here](three%20APKs/README.md) · [Signature and booking tests](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52326384630) · [Android 11 emulator](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52326866836)

| Role | Android installer | Web client |
| --- | --- | --- |
| Customer | [GramSetu-Customer.apk](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/GramSetu-Customer.apk) | [Open the public customer test](https://gramsetu-ai-customer-pilot.onrender.com) |
| Provider | [GramSetu-Provider.apk](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/GramSetu-Provider.apk) | [Private Provider](https://gramsetu-ai-provider-private.onrender.com) |
| Admin | [GramSetu-Admin.apk](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/GramSetu-Admin.apk) | [Private Admin](https://gramsetu-ai-admin-private.onrender.com) |

### Get the three apps talking

1. On a laptop, open **Private Admin**. In the owner's Render dashboard, select the corresponding service and open **Environment**. Copy the value of `GS_OPERATOR_PASS` into that site's sign-in form. Each staff site has a different pass. Keep both private. Alternatively, open the local `dist/admin.html` from the [web kit](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/GramSetu-Role-Kit.zip) or use the Admin APK. Only one Admin instance should host the test.
2. Leave Admin open, connected and in the foreground. Open **Access**. Choose **New one-use code** and use it within five minutes in the Provider APK. For the Provider website, first sign in with the Provider site's own private pass. A provider session lasts 12 hours. A new staff website login can be necessary after a server restart.
3. Give the tester only the public customer link or the Customer APK and the **customer invite** from Admin. The tester can browse without a code. Invite access unlocks booking. For a separate guided demo, the optional sample address in Wanaparthy has test inventory.
4. Use the same Admin device, browser profile and origin for the whole session. Each separate Admin installation or profile has its own private test group. Keep the host active. If it is closed, the clients disconnect. Reopening the same profile restores its saved state. The prices and crews are illustrative. No money is transferred.

**What runs where.** GitHub stores the release and tests. Render delivers the customer interface and protects both operator web pages with a server-side access check. The Admin browser or phone holds the shared test data. The six clients can mix web and Android in the same test group. They communicate through direct WebRTC connections and public PeerJS signalling. Restricted networks can block direct connections. Use synthetic data only.

**Voice and guidance.** The in-app audio channel uses WebRTC. Device speech and built-in job guidance are available without a model credential. The Node server in the source kit has separate, optional Sarvam integrations. Authenticated model explanations and automated outbound calls are disabled in this release.

[Read the test steps](three%20APKs/README.md) · [Review the cross-device test](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52328284088) · [Source](role-pilot)

## Earlier single-device version · GramSetu 3.0

[**Download Android APK**](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/GramSetu-3.apk) · [**Complete kit with source and tests**](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/GramSetu-3-Kit.zip) · [**Download web app**](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/GramSetu-3.html) · [**Launch guide**](GramSetu-Launch-Guide.pdf)

Open the APK on an Android 8+ test phone with an up-to-date WebView. Or extract the kit and open **index.html** in a modern browser. The HTML link may display source until saved. Use English, Telugu or Hindi.

- **Residents** can search by place or postal PIN, use GPS, set a map pin and save a service address. An unserved area can request activation. The optional sample offers 24 services across agriculture, house help, repairs and local skills.
- **Providers** join from Earn, choose travel villages, set a price and availability and apply for review. A job moves from acceptance through completion to customer approval and a separate payment receipt. Disputes freeze settlement.
- **Administrators** approve providers and manage coverage, individual services, nearby villages, health contacts and external payment records. Open Account → GramSetu Admin or the separate launcher. In practice, switch roles from a booking to try both sides.
- **Health** offers directory contact and a dialler handoff. Confirm local coverage first. Do not call health or emergency numbers for testing.

The APK and portable web page are single-device practice builds. All rates and listings are illustrative. Cash and manual settlements record external actions. No funds are moved. The kit includes an authenticated Node 24 and SQLite pilot for separate users. Extract it and follow README.md and docs/OPERATIONS.md. The opt-in Sarvam outbound adapter is disabled by default and tested with a simulated transport. It has not placed a live call.

The postal index adapts [GeoNames](https://www.geonames.org/export/zip/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Coordinates are approximate. [OpenStreetMap attribution](https://www.openstreetmap.org/copyright) · [District directory](https://wanaparthy.telangana.gov.in/medical-health/).

---

## Earlier hackathon builds and recordings

**Hear the quote before you book. Decide again if anything changes.**

A farmer in Wanaparthy needs a tractor for three acres. Ravi offers 7:00 AM at ₹3,600, then cancels. Latha can come at 7:30 AM for ₹3,750. GramSetu shows both offers and waits for a new decision. The farmer decides whether to pay ₹150 more and wait another 30 minutes.

**Sarvam Year-End Hackathon 2026 · Open Initiative · English / తెలుగు / हिन्दी**

[**Download the 15-second phone demo**](https://github.com/PraneethNyk/gramsetu-ai/releases/download/checkpoint-2-51951306893-1/checkpoint-2.mp4) · [GitHub release](https://github.com/PraneethNyk/gramsetu-ai/releases/tag/checkpoint-2-51951306893-1) · [Recording workflow](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/51951306893)

Play with sound. In this 1080 × 1920 mobile browser recording, the script selects Telugu, plays the Sarvam Bulbul quote for three acres and taps confirm. The booking uses sample providers and prices.

## Village 2.1 on Android and the web

[**Install the Android APK**](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/village/GramSetu-Village.apk) · [**Save the web app**](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/village/index.html) · [**Download the complete Village source**](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/village/GramSetu-Village.zip) · [Business and technical guide](GramSetu-Guide.pdf)

For Android 8+ with a current WebView, open the APK from Downloads and launch **GramSetu 2.1**. It installs separately from both earlier versions. Alternatively, extract the Village ZIP and open **index.html** in Chrome. The website and APK use the same bundled interface. The direct HTML link may display source in a browser. Save the file locally or use the ZIP.

### Try the cancellation flow

1. Choose తెలుగు, हिन्दी or English. Select Tractor and keep three acres, tomorrow at 7 AM.
2. Review Ravi’s ₹3,600 quote. Play the spoken price before confirming.
3. Try a provider cancellation, then open **My requests**. The list shows Latha’s new ₹3,750 offer at 7:30 AM alongside the cancelled price and time. Reopen it to accept or decline. The app remembers that a decision is pending after a restart when local storage is available.
4. Explore **Find work** or **Guidance**. Clear local activity in **My requests** before sharing a phone. **Start over** only returns to the language screen.

| What you can try | What the prototype uses |
| --- | --- |
| Farm and household requests | Tractor, harvester, farm workers, school uniforms, carpentry, electrical work, plumbing, home help and pump repair. Sample areas are Wanaparthy, Gopalpet and Pebbair. |
| Worker view | Choose a skill and availability. Take, skip, release or complete an example job. This list is separate from resident bookings. |
| Guidance | Save a three-step checklist for farm advice, study, public exams, pension, banking or certificates. No applications are filed. |
| Trust and privacy | Review changed terms, confirm completion, rate a job, report a problem or clear activity. All activity is local. No provider or support desk receives it. |

[Android 11 test for this release](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52226487770) · [Automated Telugu screen recording](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/GramSetu-Android-QA.mp4) · [Build, checksums and test instructions](village/README.md) · [Reviewable interface source](village/source.html.in)

The Village ZIP includes 88 simulated interface checks. An Android emulator separately installs the signed package, switches to Telugu, opens Tractor, confirms a sample offer and opens Find work. The walkthrough is a silent automated test. It provides no first-time user feedback.

### How the two versions use voice

**Village 2.1** bundles 12 [authenticated Bulbul recordings](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52146869759). Stored price audio is used for the matching tractor example. Other cases show the exact amount alongside general recorded guidance. Android can optionally call the phone's own speech service for dictation and dynamic reading. A simple local parser fills a draft for review. There are no live Sarvam calls from the APK.

**The server prototype below** has four service categories, a transactional booking engine and optional authenticated Sarvam speech and language APIs. It runs independently from Village. Both versions use simulated fulfilment and pricing.

## Archived Checkpoint 3 build

[**Android test APK**](https://github.com/PraneethNyk/gramsetu-ai/raw/refs/heads/main/field/GramSetu-AI.apk) · [**Download the standalone web app**](https://github.com/PraneethNyk/gramsetu-ai/raw/refs/heads/main/index.html) · [Build and test guide](field/README.md) · [Sarvam audio run](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52146869759)

Install on Android 8+ with a current WebView or save the HTML and open it in Chrome. Start from the language choices. No account, API key, real booking or payment is involved. The tester can change the quantity or time and decline a replacement. Use **Start over** before handing the device to the next person.

This field build plays 12 prerecorded Sarvam Bulbul prompts in Telugu, Hindi and English. The default tractor offer and its replacement have spoken prices. Other combinations use spoken guidance alongside the displayed total. The Android and HTML builds share the same self-contained page. All practice state stays in memory. A separate recording with a consenting first-time user is needed to assess usability.

## Try the full server demo

Use Python 3.11 or newer. Download this repository, extract the ZIP and open **run.cmd** on Windows. The launcher installs the project dependencies into a local virtual environment and opens [the local app](http://127.0.0.1:8765). Press Enter at the hidden key prompt to try the booking flow without voice.

For a terminal installation, create a virtual environment and activate it before running these commands.

```sh
python -m pip install -r requirements.txt
python tools/launch.py
```

Keep your key on your own computer. The launcher accepts a hidden prompt or reads SARVAM_API_KEY from the environment or a private .env file. No separate map, messaging or payment keys are required. Sarvam API calls consume credits.

1. Choose **Tractor**, three acres and a morning slot. Start in any language and switch at any time on the quote.
2. With a Sarvam key, choose **Speak or type**. Say “రేపు ఉదయం ఏడు గంటలకు మూడు ఎకరాలు దున్నడానికి ట్రాక్టర్ కావాలి.” Check the transcript, then fill in the details. Confirm the date and quantity yourself.
3. Choose **See price**. The demo quotes ₹1,200 × 3. Select **Hear this quote** to hear the total before you decide.
4. Accept the offer, then select **Simulate provider cancellation**. Compare the old offer with the replacement. A second approval is required.
5. Simulate the work starting and ending. Verify completion or report a problem. Open **My requests** to see the history.

Sample providers, verification flags, rates and jobs are fictional. Provider actions are simulated on the same device. No messages or payments are sent. A local follow-up entry does not dispatch anyone.

## Where Sarvam fits

| Action | Service | What the app does |
| --- | --- | --- |
| Speak a request | [Saaras v4](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/rest-api) | Transcribes up to 20 seconds of microphone audio for correction. |
| Fill the form | [Sarvam 105B](https://docs.sarvam.ai/api/token-factory/chat-completions) | Extracts a service, quantity, date and time. Unsupported results require manual input. |
| Hear the offer | [Bulbul v4 Flash](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/rest-api) | Reads a server-generated quote in Telugu, Hindi or English. The WAV plays in the browser. |

The [API client](sarvam.py) is server-side. Only the microphone action sends a recording. The form extraction action sends the text, and readback sends the quote summary. Use synthetic input without personal information.

## How trust is enforced

- The backend checks service limits, dates, capacity and sample verification flags. Four service types cover tractor hire, harvesting, a worker group and school-uniform stitching.
- The provider's simulated acceptance, price, start time and expiry live in an immutable quote. A quote holds no capacity until the resident accepts it.
- A SQLite transaction checks booking version, price, quote ID and expiry. A database trigger blocks overlapping reservations for a resource. Replaying the same request token cannot create a second booking.
- A withdrawal releases the old reservation and excludes previously tried providers. If a replacement is found, the old agreement stays visible. If no eligible resource remains, the request enters the local follow-up queue.
- A completion report still needs the resident's approval. Disputes remain open for review.

```mermaid
flowchart TD
    A["Voice, text or form"] --> B["Resident checks details"]
    B --> C["Match a sample provider"]
    C --> D["Read and hear the offer"]
    D --> E["Approve and reserve"]
    E --> F["Work starts"]
    F --> G["Resident confirms or disputes"]
    E -->|Provider cancels| H["Release and search again"]
    H -->|Replacement| D
    H -->|No match| I["Local follow-up queue"]
```

The executable design is in [schema.sql](schema.sql), [booking.py](booking.py) and [app.py](app.py). The Day 1 notes cover the proposed [architecture](architecture.md), [booking lifecycle](booking-state-machine.md) and [rural UX](rural-ux.md).

## Test and record

```sh
python -m unittest discover -s tests -v
```

The 22 local tests use isolated databases and mocked Sarvam responses. They cover conflicting reservations, retries, invalid approvals, quote expiry, recovery, disputes and malformed audio. For an optional live round trip, set SARVAM_API_KEY privately and run `python tools/voice_check.py`. It synthesizes three example requests, transcribes them and checks four fields. This does not measure accuracy on human voices.

[Latest multilingual check](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/51951965158) · The linked December 26 test matched the service, acreage, date and time for all three scripted requests, one each in Telugu, Hindi and English. It used synthetic speech. Earlier tests missed some fields, so the app keeps the transcript editable and asks the user to check the details. This test runs independently from the recording via [voice-check.yml](.github/workflows/voice-check.yml).

To make a 15-second recording, run **record-checkpoint.cmd** on Windows. On other platforms run the following after installing the app dependencies.

```sh
python -m pip install -r tools/requirements.txt
python -m playwright install chromium --only-shell
python tools/record.py
```

The tool records a browser interacting with a temporary database and adds the exact returned WAV at playback time. A missing key or failed response stops the run. The output is `recordings/checkpoint-2.mp4`. The separate `--tour` option creates a silent local walkthrough without calling Sarvam.

The [GitHub workflow](.github/workflows/checkpoint.yml) uses a repository secret named SARVAM_API_KEY. A manual run on main or a change to that workflow runs tests and publishes the validated sample clip as a public GitHub release. It also tries the multilingual voice check separately. The workflow uses synthetic requests only.

## Limits and next field trial

The Python service is a loopback-only prototype. A browser session cookie separates local requests, with no production login, provider authentication or real identity verification. Dates use Indian Standard Time. The same session can review up to 20 recent requests. Starting fresh recording sessions does not change your local database.

The next field trial should start with one village and one service. Ask a consenting adult who has never seen the product to try it without coaching. Afterwards, ask which operator would arrive, when and for how much. Observe the response before drawing any conclusion about usability. Real operations require provider onboarding, availability checks, safeguarded accounts and a staffed process for unresolved jobs. See the [pilot plan and technical walkthrough](GramSetu-Guide.pdf).
