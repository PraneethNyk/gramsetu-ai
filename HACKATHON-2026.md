# GramSetu AI · Sarvam Year-End Hackathon

**29 December 2026 · Open Initiative**

## Entry copy

| Field | Paste-ready answer |
| --- | --- |
| Project | GramSetu AI |
| Participant | Praneeth Nayak |
| Track | Open Initiative |
| Problem | Rural households often rely on phone calls and word of mouth to find providers. It is difficult to tell who serves a village, what a job will cost and whether someone is available, especially when arranging work for family from another town. |
| What we built | A marketplace with separate Customer, Provider and Admin apps in English, Telugu and Hindi. Customers choose the village where work is needed, compare approved offers, agree on scope and price and pay after completion. Providers set the villages they serve, prices and hours. Administrators approve listings and control coverage. |
| How Sarvam fits | Saaras v4 transcribes a spoken request. Sarvam 105B matches it to a service or helps write a work brief. Bulbul v3 reads text aloud. The customer checks the service, scope and price before booking. The earlier mobile prototype demonstrates a spoken Telugu tractor quote with Bulbul v4 Flash. |
| Architecture | Three role-specific interfaces use a shared Node API and PostgreSQL database. The API checks role, coverage, pricing, stock and scheduling. It calls Sarvam server-side for AI actions with consent. Bookings and cash receipts use explicit state transitions. |
| Public source | https://github.com/PraneethNyk/gramsetu-ai |
| Live customer URL | https://gramsetu-ai-customer-pilot.onrender.com/ |
| Earlier demo video | https://github.com/PraneethNyk/gramsetu-ai/releases/download/checkpoint-2-51951306893-1/checkpoint-2.mp4 |
| Android downloads and source bundle | https://github.com/PraneethNyk/gramsetu-ai/tree/main/three%20APKs |

Use the email registered on Luma if the organizer asks. Add only confirmed team members and the actual Discord username if requested. The final form and field names come from the organizer.

## Daily checkpoints

### Dec 27 · Checkpoint 3, The Stranger Test

The announcement asked entrants to hand the app to someone seeing it for the first time, give no walkthrough and record what happened. Obtain their consent before sharing the recording. The [form](https://tally.so/r/X5qPvY) showed closed on Dec 29.

**Project update:** GramSetu AI is a rural service booking app with a Telugu tractor-booking flow and spoken guidance. An automated Android run exercised the local interface using sample data. The first-time participant recording and feedback are unverified.

[Dec 27 authenticated Bulbul recordings](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52146869759) · [Automated Android UI recording](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/GramSetu-Android-QA.mp4)

### Dec 28 · Project progress draft

The Dec 28 checkpoint announcement and form were unavailable for verification. This copy describes project progress.

**Progress:** GramSetu separated Customer, Provider and Admin into their own interfaces and moved approvals, pricing, village coverage and bookings to a shared database. Browser tests exercised changes across the roles. Android launchers for the connected apps open the corresponding role sites.

[Marketplace verification](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52378685920) · [Three APK install and browser handoff checks](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52377328223)

### Dec 29 · Final entry

The [official FAQ](https://www.sarvam.ai/year-end-hackathon/faq) gives **12:00 am IST on Dec 30**, the midnight ending Dec 29, as the cutoff. The [official event page](https://www.sarvam.ai/year-end-hackathon) says the public update form is for the leaderboard and directs entrants to [Discord](https://discord.com/invite/5rAsykttcs) for final instructions. The final Discord announcement and form were unavailable for verification. Both the older Checkpoint 2 and 3 forms showed closed.

Use the project answers above with the organizer's final form. Preserve the submission confirmation and exact sent links. Prior authorization to submit an earlier checkpoint does not establish that a receipt was issued.

## Evidence

| Evidence | What it establishes |
| --- | --- |
| [Dec 29 authenticated Sarvam run](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52448908208) | The current Node adapter used the repository secret to call Bulbul v3, Saaras v4 and Sarvam 105B. Each of three scripted examples yielded playable speech, a transcript and a tractor match. The English transcript contained misheard words. This is why the UI keeps the transcript editable. |
| [Three-role marketplace checks](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52448908296) | Tests in isolated browsers and PostgreSQL cover provider approval, pricing and coverage sync, checkout, stock, cash settlement and account isolation. The Google sign-in test uses a simulated issuer. |
| [Dec 26 prototype voice verification](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/51951965158) | Authenticated tests on a separate prototype processed one scripted request per language. |
| [Dec 26 15-second recording](https://github.com/PraneethNyk/gramsetu-ai/releases/tag/checkpoint-2-51951306893-1) | A portrait recording with an authenticated Bulbul v4 Flash voice and fictional quotes/providers. It is evidence of the earlier phone demo. |
| [Signed-out website checks](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52448908208) | The three public entry points served the expected clients. Protected roles denied signed-out API access. |
| [Verified APK archive](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52378829464) | Release ZIP and three test-signed Android browser launchers passed integrity checks. The bundled source reflects its packaged release. Main contains the subsequent Sarvam matcher fix. |

The authenticated Dec 29 run exercised the same adapter used by the web service from GitHub Actions. Activation and calls from the hosted marketplace still require private owner configuration. No first-time participant recording, user feedback, production accuracy metric or final submission receipt was verified.
