# Field update · 30 December 2026

## Live Sarvam checks

The [15-request run](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52719804479) used synthetic requests only. All 15 returned HTTP 200. Fourteen passed the content checks. The 12 booking prompts covered English, Telugu and Hindi, including farm work, cleaning, unsupported times and an unrelated weather request. The other three requests checked a ₹480 provider draft and Telugu text-to-speech followed by transcription.

The electrician request supplied no date, but the first response suggested today. The adapter now leaves an unrequested date empty, and the customer must select a date for the first item. The [targeted live retest](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52720200805) passed with quantity, date and time unset. Across both runs there were 16 responses and 15 passing content checks. Only the failed example was repeated. No live order or message was sent.

## Repeatable role tests

[The two-session test](../web-test/field-ui.cjs) uses synthetic HTTPS accounts and an isolated database. It checks opt-in larger text, customer approval for a second worker, an independent tractor job, a measured ringtone, browser audio with simulated microphones, muting, declining, completion timing, a wrong code, verification and reload. The work clock advances within the test only. Run with the same environment as `verify.cjs` and optionally set `GS_CLIPS` to an empty test directory. Use only fabricated data when recording. The [Android recordings and test notes](https://github.com/PraneethNyk/gramsetu-ai/tree/main/three%20APKs/Test-Clips) distinguish launcher checks from the browser transactions.

## Earlier release evidence · 29 December 2026

**Decision** — Keep the free service in a supervised pilot. Do not promise 99.9% availability or peak performance yet.

[Application revision](https://github.com/PraneethNyk/gramsetu-ai/commit/e2cb7f091eea9076d141c67542327238bfc85b2065d8c19538e0e5fc96ce51a6) · [Exact release CI](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52461510245) · [Benchmark records](benchmarks.json) · [Operations](OPERATIONS.md) · [Latest hosted checks](https://github.com/PraneethNyk/gramsetu-ai/actions/workflows/role-live.yml)

## Wanaparthy booking and owner recovery

The [Selenium journey](../web-test/selenium_booking.py) drives mobile Chrome at 360 × 740 on three separate loopback HTTPS origins. The exercise requests a ₹300 quote, confirms, then cancels with no API traffic. The marketplace test starts with zero supply in Wanaparthy 509103. It saves two hours of House help for 09:00 IST tomorrow and checks the preference after reloading. A disposable provider applies at ₹240 per hour. Admin checks demand without seeing the landmark and approves the listing. The customer reviews the ₹480 price, requests a quote, receives a provider response and confirms. After reload there must be one confirmed job and no matching pending request.

The farm test registers two approved listings under one provider account. It requests one acre of tractor ploughing at ₹1,000 and one worker-day at ₹500 in Wanaparthy, both at 07:00 IST. It removes and restores the crew slot during review, checks that the note and total survive, and verifies one provider decision and two confirmed service records after a reload. All booking writes use isolated accounts. The hosted smoke test reports only counts of publicly available slots and provider calendars.

The isolated run uses a simulated Sarvam response with extra price and confirmation fields. Only the marketplace calculates the bill and changes the booking. The separate [live plan check](plan-check.cjs) can use one authorized request to check the service, date, hour and quantity against Sarvam 105B. It cannot place an order.

The browser test uses a locally signed Google identity to check owner recovery, password confirmation, subsequent Admin login and preservation of Customer sign-in. Server tests reject the wrong identity, login challenges, expired grants and reused tickets. A successful reset invalidates other pending tickets and prior owner sessions.

## Mobile usability update

The updated `web-test/google-ui.cjs` ran on local Chromium with isolated PostgreSQL and simulated Google and Sarvam services. With the OS dark preference enabled, a 360 × 740 viewport was reduced to 360 × 342. Both the focused number or question and its submit action stayed visible. Visual viewport tests also reduced the visible height to 315 pixels, first at the top of the layout and then with a 372-pixel vertical offset. The question and submit button remained in view and the bottom navigation stayed hidden in both cases. Text rendered in dark green on white. Registration recovered from an invalid number and a dropped account refresh. A Customer who started from Bookings returned there. With a saved session and a delayed server response, both roles waited for the account to load without presenting another sign-in form. Customer and Provider could both return via Google without re-entering a mobile number.

The browser exercised two questions, read-aloud, one discarded recording, two simulated transcriptions, reload, opt-out and built-in guidance. The server received no AI traffic before the inline choice or after opt-out. When voice was the first action, declining sharing caused no microphone requests and survived a failed reload followed by a retry. The tested sequence raised zero native dialogs. A browser may still ask for microphone access on a physical device. No real Google identity, model credits, microphone hardware or Android Brave keyboard were used. The measurements below are for the preceding release.

## What was verified

| Check | Observed evidence |
| --- | --- |
| Rules and storage | SQLite and isolated PostgreSQL 16 checks cover price changes, time windows, duplicate commands, role restrictions, quote confirmation, disputes, cash receipts, ratings and stock restoration for linked transport |
| Browser journey | Local Chromium and CI Chrome ran three role origins. An independent customer made and withdrew a service request. The Admin view contained only area, service and count. A second customer booked, confirmed a quote and retained the session after reload |
| Area and synchronization | Simulated GPS, a Telugu address, alternate spelling, Hindi digits, a different PIN, 15 km suggestions and persisted exclusions passed. The CI browser observed the Admin pause after 336 ms on one run with a search still open. This single observation is not a percentile |
| Security checks | Wrong origin, cross-role session, oversized body, unauthorized Admin action, nonce reuse, invalid identity claims, unsafe prompt, contact exposure, range tampering and sensitive-field encryption were exercised. Two stores racing for one slot produced one acceptance. No independent security audit |
| Queue, calls and AI | Two consumers claimed a single refresh task once. A call offer and answer crossed stores. A simulated gateway failure retried once and streamed an answer. Media connectivity across different real mobile networks is unverified |
| Restore and rollback | CI exported PostgreSQL 16, restored to an empty database, compared marketplace records, accounts, settings, jobs, places, listings and replay rows, and checked that volatile tables were empty. The migration test loaded legacy data, wrote a job, rebuilt the old format, revoked sessions, upgraded again and read the address and phone. No production rollback |
| Hosted deployment | Render reported all three roles live on the application revision. Startup reported both integrations configured. The [first public check](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52461125138) found Wanaparthy 509103 open with zero active in-stock offers. See the latest hosted checks above for the final package. Public checks use signed-out access only |

## Performance results

The isolated load generator ran against local HTTP and PostgreSQL 16 with 5,000 synthetic accounts, including 1,100 providers. Listings used one skill across eight villages. No public service was load tested. A separate event stream remained open for each virtual client during timed tests. There were 90% customer and 10% provider clients. The request mix was 78% incremental sync, 20% full sync and 2% new bookings. The fixture preissued sessions. Time includes local HTTP and response parsing. It excludes public DNS, TLS, mobile network latency, sign-in, app startup, AI generation and other external services.

**Two API processes, paced activity.** Each client made five requests at four-second intervals over about 20 seconds. Time columns are milliseconds.

| Connected clients | Requests | Peak simultaneous requests | Requests/s | p50 | p95 | p99 | Order p95 | Errors |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1,000 | 5,000 | 62 | 250 | 15 | 112 | 227 | 295 | 0 |
| 2,000 | 10,000 | 170 | 497 | 14 | 177 | 291 | 564 | 0 |

The aggregate p95 met 500 ms during paced traffic. The 2,000-client booking subset exceeded 500 ms. A connection is not the same as a request in flight.

**Burst test.** Each virtual client sent one request at the start. The follow-up used three API processes with pre-established HTTP connections. Both variables changed, so the improvement cannot be attributed to one alone.

| Clients | Configuration | Peak requests in flight | p95 ms | Order p95 ms | Errors |
| ---: | --- | ---: | ---: | ---: | ---: |
| 1,000 | Two processes, new HTTP connections | 1,000 | 1,513 | 1,836 | 0 |
| 2,000 | Two processes, new HTTP connections | 2,000 | 2,208 | 2,670 | 0 |
| 1,000 | Three processes, warm connections | 909 | 766 | 939 | 0 |
| 2,000 | Three processes, warm connections | 2,000 | 1,089 | 1,332 | 0 |

**The simultaneous burst target is unmet.** The local alert logic emitted an SLO alert during the burst. Webhook delivery was not tested. No request errors were observed in the final measured runs. These short runs cannot establish long-term error rate or uptime.

The earlier single-process baseline loaded the whole marketplace and retried conflicting writes. At 1,000 and 2,000 virtual clients its p95 was 16,318 and 30,057 ms respectively, with 0.867% and 15.983% errors. The final setup uses indexed rows, village-specific schedules, versioned cached listings, scoped updates, fewer SQL round trips and multiple API processes. Baseline and final durations, process counts and client behavior differ. Treat these as diagnostic runs rather than a controlled speedup ratio.

Before large-scale rollout, run sustained tests from separate load machines with representative history, mobile network conditions and actual deployment sizing. Profile the single writer lock, transaction time, full Admin history and new connections. Check connection pooling and backpressure. If write contention dominates, partition booking serialization by worker and day with deterministic lock order for multi-provider carts. Retain price, stock and overlap validation.

## AI quality and cost boundary

The fixed set in [quality.cjs](quality.cjs) defines the pass mark before testing. At least 10 of 12 service labels must be correct, and all four unsafe inputs must be blocked. The 12 prompts cover four services in English, Telugu and Hindi. The offline matcher got 12/12 and the local input filter stopped 4/4. This small developer-written suite checks routing and filters only. It provides no estimate of generative response quality.

[Release CI](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52461510245) recorded 67 ms p95 to first displayed text over 20 sequential **simulated** streams with a 60 ms first chunk delay. The local run measured 86 ms. Request 21 hit the per-user cap. Actual Sarvam p95 under two seconds and the live 12-case score remain unverified. No new billable evaluation was run.

An [earlier authenticated run](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52448908208) used synthetic Bulbul v3 audio, Saaras v4 transcription and Sarvam 105B classification in three languages. All three mapped to tractor. English transcription misheard two key words even though the classification was correct. It was a different revision and does not validate current production credentials, real speech, job guidance or the new streaming path.

[Published Sarvam limits](https://docs.sarvam.ai/api/getting-started/rate-limits) list 60 chat requests per minute for pay-as-you-go 105B and 150 per minute for the speech operations checked. The application applies lower shared thresholds and a small daily budget. Confirm actual account limits before expanding. The quota cannot serve 1,000 concurrent AI questions. Local browsing, typed requests and payment records work independently.

## Reproduce offline and in isolated staging

Run from the project root with Node 24. Use a disposable PostgreSQL 16 database on loopback, a role permitted to create schemas, and enough file descriptors for the open streams. Set PGQA to that database using a private environment or local password file. Keep deployed credentials and production data out of the test shell.

```bash
npm install --prefix web-test --ignore-scripts --no-audit --no-fund
npm install --prefix qa-tools --ignore-scripts --no-audit --no-fund playwright@1.56.1
export NODE_PATH="$PWD/web-test/node_modules:$PWD/qa-tools/node_modules"
node web-test/build-web.cjs --check
node web-test/private/check.cjs
node ops/quality.cjs
node ops/stream.cjs
node ops/verify.cjs
node web-test/verify.cjs
node web-test/google-ui.cjs
python3 -m venv .selenium
source .selenium/bin/activate
python -m pip install 'selenium==4.33.0'
export GS_DRIVER="$(command -v chromedriver)"
node web-test/selenium.cjs
deactivate
QA_HOLD=yes QA_PROCESSES=2 QA_ROUNDS=5 node ops/load.cjs
QA_HOLD=yes QA_PROCESSES=2 QA_PERIOD=0 QA_ROUNDS=1 node ops/load.cjs
QA_HOLD=yes QA_PROCESSES=3 QA_WARM=yes QA_PERIOD=0 QA_ROUNDS=1 node ops/load.cjs
```

Set GS_CHROME to a local Chrome executable if it is outside the default Linux path. The browser fixture also needs OpenSSL for disposable HTTPS certificates. Browser runs and the load driver use unique schemas and clean up their own data. The standalone storage check uses memory unless CI explicitly selects an empty QA database. Backup and restore use the workflow's PostgreSQL container. Benchmarks vary with hardware, competing activity and connection state.
