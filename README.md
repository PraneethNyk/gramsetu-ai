# GramSetu AI

**Book local work in English, తెలుగు or हिन्दी.** Select the village where someone needs help, agree on the scope with a provider and pay after the work is complete. The customer can book for a family member with their permission.

[29 December hackathon entry and verification evidence](HACKATHON-2026.md)

## GramSetu 6 · Connected village marketplace

| Role | Open in browser | Android 8+ |
| --- | --- | --- |
| Customer | [Find a service](https://gramsetu-ai-customer-pilot.onrender.com/) | [GramSetu-Customer.apk](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/GramSetu-Customer.apk) |
| Provider | [Offer a service](https://gramsetu-ai-customer-pilot.onrender.com/provider.html) | [GramSetu-Provider.apk](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/GramSetu-Provider.apk) |
| Admin | [Manage the area](https://gramsetu-ai-customer-pilot.onrender.com/admin.html) | [GramSetu-Admin.apk](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/GramSetu-Admin.apk) |

[All three APKs, source, checks and operating guide](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/GramSetu-Full-Pilot.zip) · [Checksums](https://github.com/PraneethNyk/gramsetu-ai/blob/main/three%20APKs/SHA256SUMS.txt)

All three apps use one marketplace. An Admin browser can be closed after setup. No invite link, access code or device pairing is required. The Android packages are test-signed online launchers that open the role sites through a browser. Earlier offline builds do not sync with this release.

**Wanaparthy 509103** · [Try a practice booking](https://gramsetu-ai-customer-pilot.onrender.com/?practice=wana) for House help. It runs entirely on the device with a simulated quote. No account, visit or payment is involved.

For a live request, sign in and type or say “House help tomorrow at 9 am for two hours” under **Plan with Sarvam**. Tap **Plan request**, then review the service, quantity and time. You can also pick a service manually. If nobody is available, choose **Request a provider**. Open **Bookings** to check for a match, change the request or withdraw it. Only an approved provider with capacity can receive an order.

[Reset the owner password](https://gramsetu-ai-customer-pilot.onrender.com/?recover=owner) with the Google account registered as owner. Set a unique password of at least 12 characters, then open [Admin](https://gramsetu-ai-admin-private.onrender.com/). The reset closes earlier owner sessions.

[Local setup and recovery](ops/OPERATIONS.md) · [API reference](ops/API.md) · [Load and release evidence](ops/VERIFICATION.md) · [Village launch guide](ops/FIELD.md)

### Make the first service bookable

1. **Admin** signs in with the private owner email and setup password. Set a new password of at least 12 characters at first sign-in. Check that the village and service are open.
2. **Provider** creates an account with mobile number, opens **My services → Become a provider**, chooses a skill, sets a price and a travel radius, reviews the suggested villages, deselects unsuitable routes, chooses hours and applies. Shop listings also need stock.
3. **Admin** independently checks identity and skill, then approves under **Provider checks**. A pending application remains private. Admin can inspect live supply and adjust the village centre. Open both the base village and the destination for that service.
4. **Customer** selects the same area, chooses a matching time, reviews the price and signs in to book. The provider can discuss conditions and quote. Changes require customer agreement. Use **Requests** and **Bookings** to follow the work.

A new database contains service definitions and eight initial localities, with no invented providers or bookings. Searching another area is supported. Availability depends on the actual provider roster and the Admin's coverage settings.

### Mobile sign-in and voice

**Provider sign-in** · Open [Provider](https://gramsetu-ai-customer-pilot.onrender.com/provider.html) directly or use the existing Provider APK. Both use the same Google sign-in domain as Customer. Each role has its own account and session. If you are looking at an old Google error page, close it and open the Provider link again.

**30 December verification** · The [initial 12 live Sarvam calls](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52573529022) all returned HTTP 200. Ten passed the content checks, including the Telugu speech round trip. A Hindi duration and a provider draft needed corrections. The [two targeted retests](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52684398982) verified the duration and the ₹480 draft and exposed a wrong relative day. The [last live check](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52684573852) returned the intended plumber, 31 December, 11:00 IST and two hours. These were 15 calls across successive versions with synthetic data. No order was placed through Sarvam.

The [mobile Selenium run](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52684573530) tested the old Provider link, the Android entry URL, role isolation, first and returning sessions, an actual password login with a disposable account, a draft and one confirmed Wanaparthy booking. This run used isolated PostgreSQL, a locally signed Google identity and simulated AI responses. [Hosted checks](https://github.com/PraneethNyk/gramsetu-ai/actions/workflows/role-live.yml) stop at the real Google account screen without entering personal credentials.

[Mobile Selenium and PostgreSQL run](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52561849908) · [Live Sarvam 105B plan check](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52561850053)

On 29 December, one live Sarvam request for Wanaparthy matched House help for two hours on 30 December at 09:00 IST. The separate Selenium test used disposable accounts, simulated AI and a test provider. It verified ₹480 for two hours, one confirmation after reload and no address disclosure to the provider before confirmation. The test price is illustrative.

Choose Google first. For a new Customer or Provider account, add an Indian mobile number once and select **Finish sign-in**. Existing Google accounts resume their activity directly. On the first Sarvam action, choose whether to share text and voice for this tab. Change the choice under **Account**. Your browser may ask for microphone permission separately.

### What runs today

- 38 bookable service types across farm work, home help, repairs, construction, tailoring, tuition, solar, compost and transport. A bulk compost request can reserve tractor transport with the order.
- Private job messages, in-browser audio where connectivity permits and cash receipts after completion. Health contacts require local verification. Learning and job guides link to official resources.
- Separate Customer and Provider accounts. Email and password registration with an Indian mobile number works while Google is unconfigured. Phone and email entry do not prove identity. The owner can enable Google Identity Services and optional Sarvam assistance under **Account settings → Sign-in & Sarvam settings**.
- PostgreSQL stores accounts, approvals and bookings. The free database expires **28 January 2027 at 1:30 am IST**. Complete an export and migration by 27 January. Free web services can take a minute to wake.

### Technical and business notes

[Operating guide, setup and recovery](three%20APKs/README.md) · [Marketplace rules](web-test/src/core.js) · [Shared API](web-test/private/market.cjs) · [Sarvam integration](web-test/private/assistant.cjs) · [Test runs](https://github.com/PraneethNyk/gramsetu-ai/actions)

The pilot records payment directly between customer and provider. There is no subscription, payroll, card collection or automatic payout. Before expanding coverage, review support capacity, provider vetting, identity recovery, consent, data retention, signing keys and long-term hosting. See the verification record for separate offline, simulated and prior authenticated checks.

<details>
<summary>Historical hackathon work and archived single-device builds</summary>

The sections below document older versions. Use the links above for current downloads, access rules, synchronization and deployment.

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

</details>
