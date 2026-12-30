# GramSetu 6 API

The browser calls the Admin HTTPS origin. Base URL [gramsetu-ai-admin-private.onrender.com](https://gramsetu-ai-admin-private.onrender.com/healthz). Administrative access requires a staff session. See [setup and recovery](OPERATIONS.md).

Use POST JSON on the routes below unless marked GET. Every POST must have a recognized Customer, Provider or Admin Origin, `Content-Type: application/json` and `X-GramSetu: 5` for wire compatibility. The browser selects its own origin. Origin checking is independent of authorization. The public `/provider.html` page sends `X-GramSetu-Role: provider` on every request including the event stream. The server accepts this selector only from the Customer site. Any other value is refused. The original Provider origin continues to use its default role. Customers and providers send separate `X-Session` tokens and the server checks the account role. Admin uses a Secure, HTTP-only, SameSite Strict cookie from the same origin. Never put credentials in query strings.

| Route | Access and request | Result |
| --- | --- | --- |
| GET /livez | API or Provider | Process liveness |
| GET /healthz | API or Provider | Readiness and role header, API checks PostgreSQL |
| /api/config | Customer or Provider, empty object | Public Web client ID if enabled, one-use challenge and nonce |
| /api/signin | `google` with credential and challenge, `finishGoogle` with pending and phone, or `password` with email and password | One-time profile continuation for a new Google identity, otherwise session and expiry. Staff receive a cookie |
| /api/logout | Current session | Revokes that session |
| /api/sync | Guest Customer or authorized member, optional area, rev and catalog | Account, incoming call prompts, AI flag and role-filtered view if changed |
| /api/events | Same gate as sync, area and rev | Fetch-based event stream carrying revision numbers, no profiles or addresses |
| /api/action | Signed-in, unique key and command, optional top-level area for response | Updated view and affected ID, list of IDs or preference |
| /api/signal | Current booking participant, job id, act and room when known | Temporary audio negotiation or ended status |
| /api/guide | Allowlisted topic | Cached official links, or pending with built-in guidance |
| /api/assist | Consent, en, te or hi, and task match or plan with text, job, or topic with question | Catalogue ID, structured suggestion or proposed plain text |
| /api/transcribe | Consent, lang, audio type and base64 audio | Short transcript from Saaras v4 |
| /api/speak | Consent, lang and text up to 850 characters | Base64 MP3 from Bulbul v3 |
| /api/settings | Admin only, empty object or save payload | Client ID, integration presence, daily cap, estimated aggregate spend on read |
| /api/metrics | Admin only | Per-process request counters, recent non-AI p95, error rate and connected streams |

## Owner password recovery

With Google enabled, the Customer origin can request a separate challenge via `/api/config` with `{"recovery":true}`. Send the Google credential and challenge to `/api/signin` with method `checkOwner`. Only the configured primary owner can receive a single-use, five-minute ticket. Submit method `resetOwner`, `pending` and `newPassword` to the same route. The server consumes the grant, updates the owner password and revokes old owner sessions in one transaction. It returns `{"reset":true}`. Log in separately on Admin. Never log the credential, ticket or password.

## AI privacy

For a signed-in Customer, `task: "plan"` sends a request of up to 350 characters with catalogue units and the IST date range to Sarvam 105B. Text can also come from a user-reviewed voice transcript. The server filters the result to service, quantity, date and start hour. Unsupported values are null. The UI flags defaults and the customer reviews the fields before a separate action. This endpoint cannot assign a provider, quote a price or place an order.

The first requested AI action offers a choice inside the page. The decision stays in session storage for that role and user, with a memory fallback. Signed-out clients and users who declined sharing do not send AI requests. Each AI route independently requires a valid session and `consent: true`. Changing the decision in Account, signing out or expiring the session stops future sharing. Discarding a recording before transcription stops the microphone without uploading it.

## Client sequence

1. Load a view with `{"area":"wana"}` or an empty object for first browse. Keep the returned rev and catalog with the current role and address only. For a changed address omit both. Merge partial views if unchanged listings and places are omitted. A response with no view retains the last state.
2. Sign in when needed. With Google pass the returned nonce to Google Identity Services, then send the ID credential with its server challenge. The server checks signature, audience, issuer, nonce, verified email and time. Returning role accounts get a session immediately. A new account receives `needsMobile`, `pending` and `expires` in epoch milliseconds. Keep `pending` in memory. It grants no session access. POST `method: finishGoogle`, `pending` and an Indian mobile number to the same endpoint within ten minutes. A format error leaves the continuation usable. A valid submission consumes it atomically for that role, verified subject and client ID. Restart Google on `profileExpired`. Older clients may still include the phone with `google`. New password accounts use method `create` only if Google is disabled. Admin first use can return `rotate`, requiring a newPassword of at least 12 characters alongside the private setup password. Admin expires in eight hours. Other sessions last seven days. Phone format validation is not SMS verification.
3. Subscribe to changes and refresh by sync. Never infer rights from a revision. Streams reconnect after four minutes. Clients can fall back to periodic sync.
4. For a mutation generate a new cryptographically random key, 16–80 alphanumeric characters or hyphens. Retry identical payloads with the same key. Reuse for a different command is rejected. Replay entries are eligible for removal after seven days.
5. Re-read the current job before acting. Post-booking transitions require the job’s own rev, separate from the marketplace revision. A changed total requires explicit customer agreement. Printed examples below omit outer keys and account data.

## Service coverage and booking

```json
{"op":"roster","id":"P101","radius":15,"areas":["wana","gop"],"price":300,"slots":[7,9,14],"off":[],"opt":false}
```

The owner of an approved or pending listing can choose only allowed areas. `apply` also needs name, matching phone, exp, base, service and trained. Admin `verify` with checked true and status approved records an independent review. `availability` toggles the offer. `stock` updates bags. Admin `place` controls a village, `switch` controls a service, `centre` accepts checked latitude and longitude, and `link` maintains legacy travel links. A missing village uses `requestArea` with name, mandal and pin. Admin can open it after review.

```json
{"op":"interest","area":"wana","service":"helper","active":true,"date":"2026-12-30","hour":9,"qty":2}
```

Use a future slot in the current eight-day IST window. Send date, hour and qty together, or omit all three for older clients. Saving replaces the preference for that account, area and service. Setting active to false withdraws it. A matching order clears it in the order transaction. Only the customer can see their chosen slot. Admin sees aggregate counts. There is no reservation, charge or external notification.

```json
{
  "op":"order",
  "method":"cash",
  "area":"wana",
  "date":"YYYY-MM-DD",
  "address":{"name":"Example customer","landmark":"Example gate","other":false},
  "consult":true,
  "lines":[{"service":"helper","provider":"P101","hour":9,"qty":1,"total":300,"scope":"Sweep and mop one room"}]
}
```

Replace IDs, date and amounts from the live view. The booking calendar is today through seven days ahead in IST, with starts at 07, 09, 11, 14 and 16. The amount is integer rupees for the full line. A provider ID identifies the selected listing. The server checks price, overlap, stock, permitted service, opt-in area, service duration and consent when ordering for another person. The server rejects stale requests. Fertilizer and tractor transport use a single atomic cart with pickup before transport and stock restored on cancellation.

### Tractor and crew at one site

A direct request can send `together: true` on `order` for exactly one tractor line and one farm-worker line with the same start, provider account and shared order date and address. Verify the listing owners from the current view. Different accounts use normal independent lines. Both services must be approved, active, available for their full durations and priced correctly. Only the two new lines can share the calendar. A reservation from any other order still blocks either line.

Each returned job has a reciprocal `farmMate` job ID. Send `mate` and `mateRev` from the other job alongside `id` and `rev` on joint `accept`, `agree`, `cancel` and `decline`. A provider accepts both or declines both. With `consult: true`, accepting quotes both and the customer agrees using the sum of both line totals. Before either starts, cancellation releases both. Changing one half of a joint request is disabled. After work starts, track progress and payment for each service independently.

| Actor | Commands and transitions |
| --- | --- |
| Provider | accept confirms a direct request or quotes an enquiry. counter changes price or time. decline permits a rematch where supported. assign proposes a worker for one confirmed service. go, start and finish record progress. verifyCode checks the customer’s completion code |
| Customer | agree approves a change, replace selects a new eligible provider, cancel releases an eligible booking, workerChoice responds to a team proposal, issueCode and revokeCode control completion, paidByUser records cash handed over, rate records 1–5 stars |
| Provider after payment | release with checked true creates one cash receipt for the job |
| Customer or assigned provider | message, issue and an in-browser audio call via offer, read, answer, hangup |
| Admin | resolve handles a dispute. Historical platform settlement commands do not enable online payments for new orders |

## Delegation and customer inspection

Supply the current job `id` and `rev` with each action. The provider may propose one consenting team member with `assign` and `{name, consent:true}` or take the job back with `{self:true}`. Only a name is recorded. A delegate gets no sign-in, payment or contact privileges. Each named proposal needs an affirmative customer `workerChoice` with `{accept:true}` before `go`. Declining with `accept:false` leaves the service confirmed but blocks that worker. The other service in a joint order is unchanged.

The server measures work from `start` to `finish` in milliseconds using `startedAt` and `finishedAt`. Once in `review`, the customer checks the work and requests `issueCode` with `{inspected:true}`. Only that customer’s current view contains the six-digit `completionCode`. The assigned provider sends `verifyCode` with `{code}` as a string. Never log the request, display codes to staff or copy them to a chat. Each attempt requires a fresh request key, except an identical transport retry. A code expires after ten minutes, five failed attempts, withdrawal, a dispute or a successful verification. Success records `verifiedAt`, clears the code and moves only that service to `due`. A payment must still be recorded separately.

## AI and error behavior

The streaming option `{"topic":"ssc","lang":"te","question":"How do I prepare?","consent":true,"stream":true}` returns newline-delimited JSON. Text chunks have a text field. A final record contains done and answer, or an error. Treat every chunk as untrusted text. Never send a model-generated message or take a booking action automatically. Service matching is a complete allowlisted response and cannot stream a partial ID.

The daily owner cap defaults to 12 calls and is adjustable from 1 to 80. A per-account daily cap of 20 and shared per-minute limits of 55 chat and 140 per speech operation apply. Limits are conservative relative to [Sarvam’s published limits](https://docs.sarvam.ai/api/getting-started/rate-limits). Actual team limits may differ. Daily usage and estimates reset on IST dates. A rejected input can consume a reserved attempt. A second attempt is allowed only for 429 or selected gateway errors before output and within 19 seconds. It also reserves quota. Failed streams fall back to visible errors or built-in guides. Voice has a device fallback. Slow official sources never block checkout.

The spend indicator estimates successful responses from model usage at ₹10/₹25 per million input/output tokens, ₹3 per thousand TTS characters and ₹0.49 per STT minute. It substitutes bytes for missing token counts and up to 30 seconds for an unknown audio duration. It excludes provider rounding, failed attempts and tax. Reconcile with the actual dashboard. A stored key alone proves no model call.

Errors use a single error field. HTTP 400 covers invalid, private, consent, verify, range, price, busy, stale, duplicate, state or disabled. Reload the quote before resubmitting a price or schedule change. HTTP 401 requires session renewal, 403 rejects origin or authorization, 413 rejects oversize input, 429 means quota or rate limit, and 503 indicates an unavailable dependency. General body size is 42,000 bytes and transcription allows 1,150,000 bytes.
