# GramSetu 6 operating guide

29 December 2026 · [API contract](API.md) · [Test record](VERIFICATION.md) · [Field guide](../three%20APKs/README.md)

## What to try first

Select **Wanaparthy, 509103** for the service address. A place can be open while it has zero available workers. Admin → Wanaparthy now shows the live listing count. To make a particular service bookable, open both the base and the destination, enable the service in both, approve a real provider and ask them to publish their coverage, rate and schedule. Shop products need stock. Check tomorrow at a valid time. An earlier booking may already occupy the worker.

## Run all three roles locally

Use Node 24 and current desktop Chromium. These commands use a disposable in-memory database. Closing the server clears local changes. This mode does not read the hosted database, integration secrets or the actual Admin account.

1. From the extracted project root, run `node web-test/build-web.cjs --check`. Regenerate edited pages with `node web-test/build-web.cjs`.
2. Choose a temporary local setup password with at least 12 characters. In Bash run the commands below. Avoid reusing a real password.

```bash
read -rs -p 'Local setup password ' GS_LOCAL_BOOTSTRAP
export GS_LOCAL_BOOTSTRAP
node ops/start.cjs
```

In PowerShell 7 use the following commands.

```powershell
$env:GS_LOCAL_BOOTSTRAP = Read-Host "Local setup password" -MaskInput
node ops/start.cjs
```

3. Use the exact localhost addresses. Open [Admin](http://localhost:8840), [Customer](http://localhost:8841) and [Provider](http://localhost:8842). Admin uses `owner@example.invalid` with the local password. After the first step enter that password again and choose a different private password. Admin uses a Secure cookie on localhost. Use Chromium and keep each role on its own origin.
4. In Provider, create a disposable account, select **My services → Become a provider**, choose the service and set your base. Try 0 km and 15 km. Deselect any unsuitable destinations. Select working hours, confirm the skill declaration and apply.
5. In Admin review the listing, check the verification box for this synthetic local example, approve it and open the village. The customer can browse before sign-in. Try disabling and enabling only this service. A change should appear without reloading.
6. Customer chooses a provider and an open time, adds the scope and address, and signs in before placing the order. Provider reviews it, replies or proposes changed terms. Customer confirms the final price. Check messages and the in-browser call on supported devices.
7. A provider travels and starts within the allowed time window. After completion the customer checks work, can raise a dispute, and pays directly. Both parties confirm receipt. The automated test advances its own clock to exercise these steps. Never change a server clock.
8. Stop with Ctrl+C. Clear the temporary environment variable after use.

## How the release is built

1. The browser bundle combines the shared service rules, local postal index, translations, forms, speech controls, map and call client into separate role pages. Android launchers open the hosted pages. Keep the role origins stable.
2. The static customer site and provider page call the Admin service's HTTPS API. Staff access is checked on the server. The owner’s browser can close. One authenticated user can have a separate account in each public role.
3. Each API process uses a PostgreSQL pool, default 10 connections, configurable via `GS_POOL` up to 32. Reserve database capacity for migrations and recovery. Store sessions, one-use Google challenges, budgets, booking rows, catalogue data, call negotiation and job leases in PostgreSQL. A new process can authenticate and resume work using shared storage.
4. Schema version 2 backfills the old marketplace transactionally under a migration lock. The original row remains as a legacy snapshot. Revision −2 fences older writers. A command locks the marketplace clock, checks role, price, coverage, slot and state, writes affected rows and commits an idempotency record and revision together. Cart and worker queries check the relevant slots. Demand preferences are stored separately from jobs and only aggregate counts go to Admin. The writer clock is a serial bottleneck under heavier writes.
5. Each API process caches public listings keyed by catalogue version. Schedule summaries are refreshed by revision. Changes are coalesced every 400 ms and sent as revision numbers on a POST event stream. Private data is fetched through authorized sync. Clients resync on focus, retry after disconnect and poll on a fallback interval. Draft address and roster fields take priority over remote redraws. Active quotes are revalidated server-side.
6. Official resources use allowlisted source pages. A request queues a topic and serves cached links or the built-in guide. Each API process can claim a 45-second lease with PostgreSQL SKIP LOCKED. Successful records refresh after 30 minutes. Failures back off from 15 seconds up to 30 minutes. This avoids blocking a booking on an external jobs portal.
7. Optional AI runs on the server after sign-in and consent. Service matching can select only a known service. It cannot place orders. Guidance and work drafts stream as text. Render text as text, ignore embedded commands and reject unsafe content. A user still confirms any action. Review drafts, especially numbers and work terms. Prompt filters are a partial control.

## Locations, coverage and map provenance

Search accepts scripts and aliases including Wanaparthi, వనపర్తి and वनपर्थी, PIN digits in three scripts and common post-office suffixes. PIN 506303 refers to another place. An address there is never silently moved to 509103. The GPS picker prioritizes nearby open service villages and leaves selection to the customer. A map pin never changes the service area without a village selection.

Radius means centre-to-centre great-circle distance. It excludes unavailable areas and is independent for each listing. 0 means the base. Providers can choose whole kilometres up to 200 and opt out individually. On save only checked villages are selected. New villages need a provider's selection. Previously saved link-based routes stay in use until the provider sets a radius. An Admin switch always overrides a radius. The worker checks actual road travel. Coordinates are approximate. Changes to centres can invalidate prior reach. Admin can edit **Village centre** after checking a public landmark. A custom place without a centre is eligible at its own base. Its radius beyond that base waits for location data.

Approximate points for [Wanaparthy](https://mapcarta.com/14851590), [Gopalpeta](https://mapcarta.com/37719098), [Yedutla](https://mapcarta.com/33295446), [Apparala](https://mapcarta.com/N5340658767) and [Kadukuntla](https://mapcarta.com/N5340658753) come from Mapcarta place records. Other reference points come from [Nagapur](https://natelangana.com/village/nagapur-revally-wanaparthy/), [Kothakota](https://en.wikipedia.org/wiki/Kothakota) and [Pebbair](https://en.wikipedia.org/wiki/Pebbair). Check points and PIN assignments in the field before promising travel. Map tiles © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The postal index is adapted from [GeoNames](https://www.geonames.org/export/zip/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Multiple postal records share coordinates. The postal index alone never grants provider reach.

## Deploy, monitor and recover

- Staging runs for the exact commit on GitHub Actions with PostgreSQL 16, fresh browser origins and synthetic accounts. See [role-links.yml](../.github/workflows/role-links.yml). These environments are disposable. There is no permanent public staging cluster.
- For the existing free hosting, preserve the three services and all environment settings. Admin uses Node 24, root `web-test`, build `node private/check.cjs`, start `node private/operator.cjs`, `GS_ROLE=admin`, `DATABASE_URL`, `GS_ADMIN_PASSWORD_HASH`, `GS_OPERATOR_EMAIL_SHA256` and `GS_TEAM_SECRET`. Customer publishes its own page as index, the full Provider page at `/provider.html` and the Admin launcher. The original Provider hostname still serves existing sessions and directs fresh sign-ins to the shared origin. Keep the exact origins in the client, server, content security policy and Google Console in sync.
- The primary owner can use **Forgot admin password?** on the Admin login page when Google is enabled. Verify the registered owner account on the Customer origin. The server checks the verified Google identity against the owner email digest. The one-time reset grant lasts five minutes. Saving invalidates previous owner sessions. Sign in again on the Admin origin with the new password.
- Optional additional owners use `GS_ADDITIONAL_ADMINS`, a private JSON map from normalized email SHA-256 to independently generated scrypt bootstrap hashes. Use the same passwordHash routine as the server. Never commit a credential or derive it from a shared password. Rotate on first login. Remove the mapping and invalidate existing sessions when removing staff.
- After Google account selection, returning users automatically resume their activity. New users finish the mobile step once per role. Retry an interrupted account refresh on the same screen. If the ten-minute continuation expires, choose Google again. Do not collect screenshots containing credentials, mobile numbers, session headers or continuation values.
- For a stale page, reload the role URL once. The Android launchers use these same pages. On a narrow phone, check that typed digits are dark, the submit button remains visible and the tab bar returns after dismissing the keyboard. Check Account for the current Sarvam choice. Browser microphone permission is a separate setting.
- Use a Google **Web** client with the exact authorized JavaScript origin `https://gramsetu-ai-customer-pilot.onrender.com`. Both public role pages start Google here. No Google secret belongs in the browser. If a browser blocks Google, check its authorized origins, consent-screen audience, account eligibility, pop-up settings and network errors. A 401 for signed-out staff sync is expected. Preserve the owner setup identity when redeploying.
- PostgreSQL should be private. Enforce TLS on external database connections. Use a managed encrypted volume. The app encrypts mobile numbers, village and listing payloads, jobs, signalling and integration settings with separate AES-GCM contexts derived from the deployment secret. Indexed identifiers, dates, states, legacy data and events remain sensitive. The initial legacy JSON snapshot can contain plaintext. Treat all backups as private. Never change the secret without a re-encryption migration. Keep recovery copies of it apart from dumps.
- Roll out only a passing revision. Deploy Admin API first, then the Customer site containing the Provider page, then the original Provider service. Verify each revision is live before continuing. Run `node web-test/published.cjs` against that exact release. Operator promotion is deliberate to protect the existing free database. Auto-deploy is off.
- Check `GET /livez` for process liveness and `GET /healthz` for readiness including PostgreSQL on Admin. Admin session POST `/api/metrics` returns per-process counters and the last 1,000 request window. On Render, request logs include path class, status and elapsed ms. No request body, token or address is logged. Slow or failing windows produce `slo_alert` after 100 completions if p95 ≥500 ms or 5xx fraction ≥0.5%. Optional private HTTPS `GS_ALERT_URL` receives summary alerts with a one-minute cooldown. Configure independent off-site probes for outages. Delivery and sustained availability need separate verification.
- On 503, check Admin health and Render events, cold wake, the database expiry, pool saturation and secret continuity. Check the `features` log for enabled integrations. Never publish logs containing user data. When writes time out, retry the same command with the same key. Check booking state before manual intervention.
- Export on a private machine with PostgreSQL 16 tools using `bash ops/snapshot.sh export /private-volume/gs.dump`. Use PGHOST, PGPORT, PGDATABASE and PGUSER with a protected credential source. For a restore select an empty, isolated database and use `bash ops/snapshot.sh restore /private-volume/gs.dump`. Confirm version, accounts, jobs, settings and zero sessions, then point a staging instance at it with the original encryption secret. Do not reuse identifiers or send live messages in recovery tests.
- Roll back a compatible v2 deployment by redeploying its previous tested code. For a v1 downgrade, drain all writers and workers, take and verify a private backup, then run `GS_DRAINED=backup-verified node ops/revert.cjs --legacy-format` only in an authorized maintenance shell with the production connection and secret. This reconstructs the old format, including personal data, revokes sessions and changes the storage fence. Deploy all old roles before reopening. Re-upgrade under a drain. The old code does not understand radius routing. Prefer restoring into a separate database if any check fails. No live rollback was performed.
- No automatic paid renewal. The existing free database expires **28 January 2027 at 01:30 IST**. Complete a tested cutover by 27 January. Arrange scheduled encrypted backups, alert delivery, independent monitoring, recovery drills, verified contact recovery, staff MFA, owner revocation procedures, key rotation, data retention and incident handling before a large-scale launch.

## Capacity and cost assumptions

10,000 visits per day can include repeat visitors. The load dataset is 5,000 identities including 1,100 provider accounts. Two admins are a planning assumption. Scale reads horizontally, keep the database shared, and monitor write lock latency and open stream counts. Full history for Admin is currently unpaginated. Profile a long history and support more granular write locks before increasing booking density. Direct WebRTC uses public STUN. A TURN relay is needed on some networks.

The current infrastructure uses the existing free tier. A planning example using [Render prices](https://render.com/pricing) is $25 for a Pro workspace, $50 for two API instances, $7 each for Provider and a separate worker budget, $150 for primary and standby database compute, and $6 for 20 GB of aggregate storage, about **$245/month**. A standalone worker is optional. This sizing estimate assumes a future infrastructure purchase. It has no contractual uptime guarantee. Taxes, traffic, backups, TURN, SMS and [Sarvam usage](https://www.sarvam.ai/api-pricing) are extra. See [free service limits](https://render.com/docs/free).
