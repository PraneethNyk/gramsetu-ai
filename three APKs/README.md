# GramSetu AI 6 · Field guide

**30 December 2026** · English, తెలుగు and हिन्दी · Android 8+ or a recent mobile browser

| Role | Open in browser | Android 8+ |
| --- | --- | --- |
| Customer | [Find a service](https://gramsetu-ai-customer-pilot.onrender.com/) | [GramSetu-Customer.apk](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/GramSetu-Customer.apk) |
| Provider | [Offer a service](https://gramsetu-ai-customer-pilot.onrender.com/provider.html) | [GramSetu-Provider.apk](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/GramSetu-Provider.apk) |
| Admin | [Manage the area](https://gramsetu-ai-customer-pilot.onrender.com/admin.html) | [GramSetu-Admin.apk](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/GramSetu-Admin.apk) |

[All three APKs, source, checks and operating guide](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/GramSetu-Full-Pilot.zip) · [Checksums](https://github.com/PraneethNyk/gramsetu-ai/blob/main/three%20APKs/SHA256SUMS.txt)

[Three-role local setup and operations](https://github.com/PraneethNyk/gramsetu-ai/blob/main/ops/OPERATIONS.md) · [API](https://github.com/PraneethNyk/gramsetu-ai/blob/main/ops/API.md) · [Verification](https://github.com/PraneethNyk/gramsetu-ai/blob/main/ops/VERIFICATION.md) · [Village launch](https://github.com/PraneethNyk/gramsetu-ai/blob/main/ops/FIELD.md)

[APK test clips and results](https://github.com/PraneethNyk/gramsetu-ai/tree/main/three%20APKs/Test-Clips) · The existing 5.0 launchers open the current web interface. Reopen the app or refresh a tab that was already open.

In a downloaded ZIP, open the guides in the **ops** folder. Android launchers use the same role sites as the links above.

The three sites share the same accounts and marketplace database. Customer and Provider identities are separate, even when one person uses the same email for both. Admin is restricted to configured staff. Give a customer only the Customer link. Anyone can browse and a signed-in customer can request an available service.

### 1. Start as the owner

1. Open Admin in a private browser profile you control. The launch page waits for the free server to wake. On a slow connection, let it retry before reloading.
2. Enter the owner email and the private setup password. The first successful check reveals a new-password field. Enter the setup password again, choose a unique password of at least 12 characters and press **Save and sign in**. Store it in a password manager. The setup password stops working after the owner record is created. Six attempts can cause a five-minute wait.
3. Open **Account settings → Sign-in & Sarvam settings** to manage integrations. If you have forgotten the owner password, choose **Forgot admin password?** or [recover it here](https://gramsetu-ai-customer-pilot.onrender.com/?recover=owner). When Google is configured, select the registered owner’s Gmail or managed Google Workspace account. Set a unique password of at least 12 characters within five minutes and open Admin to sign in. This signs out existing owner sessions and leaves the Customer account alone. Additional staff cannot use this flow.
4. Open a locality. Verify its name, mandal and PIN before enabling a service. Check **Village centre** against a local public landmark. The centre is used to recommend places within a provider's travel radius. Manual links remain for providers using the older travel setup. Review new coverage requests. A new locality must be opened before it can receive bookings.
5. Confirm contact details and permission before listing a health centre or ASHA worker. ASHA contacts have a 90-day listing window and require customer sign-in. A health contact opens the device dialler. This feature does not provide diagnosis or book a clinical visit.

### 2. Publish the first offer

1. Open Provider. With email registration enabled, select **New here? Create account**. Enter an email, a unique password of at least 10 characters and an Indian mobile number. With Google enabled, choose your account first. Only new providers see **Add your mobile number**. Enter or paste your number, then tap **Finish sign-in**.
2. Open **My services → Become a provider**. Choose a skill such as House help. Set a base village, a price per unit, experience, travel area, start times and days off. Review the service rules and submit. Try **0 km** for base only or **15 km** for nearby villages. Review the list and uncheck any village you cannot reach. Save separately for each skill. Use **Areas & hours** to adjust an existing service.
3. Check the pending application under Admin → **Provider checks**. Verify identity and work ability outside the app. Record approval only when satisfied. The listing then becomes eligible at its current rate. Check that the provider has enabled availability. For compost, add stock in bags.
4. Admin can close the village, disable individual services, unlink a route or suspend a listing. Those changes restrict new work. Review already confirmed jobs separately.
5. For new listings, select a base and a radius between 0 and 200 km. Only villages you select are saved. Older listings keep their approved links until you enter a radius. Distances use village centres. Check the road, hours and travel cost before agreeing.

### 3. Book and complete the work

1. Open Customer and confirm the service locality, PIN and landmark. For Wanaparthy select **509103**. If no provider is available, sign in, choose a date, start time and quantity, then tap **Request a provider**. Follow or withdraw it under **Bookings**. Admin sees aggregate counts only. A saved request reserves nothing. When a matching provider is available, select **Check availability** and review the provider and price. To practise without contacting anyone, use [the Wanaparthy exercise](https://gramsetu-ai-customer-pilot.onrender.com/?practice=wana).
2. Choose a service, quantity, scope and available start time. For House help, include the floors and tasks. For compost, choose collection or an available tractor trip after shop pickup. Both portions must be available. They appear as separate work items.
3. Review the total and address. If booking for another person, confirm their consent. Sign in or create an account to submit. You can review terms before agreeing. The booking service rechecks stock, time, price and coverage. If price or availability changed, select a valid option again.
4. Provider opens **Requests** or the new-work panel under **My services**, reviews the job and accepts, proposes terms or declines. An enquiry becomes a quote, which Customer confirms. Use private messages for scope. Audio uses browser microphones and WebRTC. Both parties must be online. Phone numbers stay out of ordinary order messages.
5. For a confirmed service, open **Who will come? → Send a team member**. Enter a consenting worker's first name and ask for approval. The customer can approve that worker or ask for someone else. The provider can also choose **I will do this work**. Each service keeps its own assignment and the provider remains responsible. Team members never need the provider's password.
6. The provider records departure, start and finish. Both people can see time spent from start to finish, excluding the wait for approval. The customer inspects the work. If something is wrong, use **Report a problem** instead of giving a code.
7. If satisfied, check **I checked this work and accept it** and tap **Show completion code**. Show the six digits to the provider for this service only. The provider enters them and taps **Verify completion**. The code expires after ten minutes or five incorrect attempts. The customer can withdraw it and request a new one. Never give anyone a banking or sign-in OTP.
8. Pay the provider separately. The customer records payment, and the provider acknowledges cash to generate a receipt. The customer can then rate the job.

**Sound and readability.** Open the account settings to enlarge text or change the ringtone. On the customer and provider screens, tap **Turn on and test sound** once after opening the app. Tap **Private audio call** on the booking to call. The recipient can silence a ring, answer or decline. Keep both apps open and allow microphone access to speak. A closed or suspended browser cannot reliably ring. Use a private message if networks prevent a direct audio connection.

**Tractor and crew together.** Add Tractor ploughing and Farm workers for the same time, date and address. When one provider manages both listings, choose **Request both together** for a direct request or ask about conditions first. The provider must have a separate crew and tractor operator to accept both. Until either service starts, cancellation applies to both. To change the time, cancel and request both again. Each completed service has its own receipt. If a slot changes during checkout, review the alternatives before sending. The app keeps your work instructions.

**Troubleshooting.** The app uses a live revision stream, automatic reconnection, periodic checks and refresh on return to the app. While editing, a refresh prompt protects unfinished work. If an offer is missing, check approval, availability, the selected village and route, date, quantity, slot and stock. Saving a service alone does not approve it. If disconnected, reopen the launch links, wait for the server and check Bookings before retrying. Old local orders are not imported. The app starts without fictional orders or workers.

### 4. Connect Google and Sarvam

**Latest Sarvam check** · [15 synthetic requests](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52719804479) returned HTTP 200. One plan invented a date. The adapter now leaves missing dates empty, and the [targeted 16th request](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52720200805) passed.

**Earlier verification** · The [initial 12 live Sarvam calls](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52573529022) all returned HTTP 200. Ten passed the content checks, including the Telugu speech round trip. A Hindi duration and a provider draft needed corrections. The [two targeted retests](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52684398982) verified the duration and the ₹480 draft and exposed a wrong relative day. The [last live check](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52684573852) returned the intended plumber, 31 December, 11:00 IST and two hours. These were 15 calls across successive versions with synthetic data. No order was placed through Sarvam.

The [mobile Selenium run](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52684573530) tested the old Provider link, the Android entry URL, role isolation, first and returning sessions, an actual password login with a disposable account, a draft and one confirmed Wanaparthy booking. This run used isolated PostgreSQL, a locally signed Google identity and simulated AI responses. [Hosted checks](https://github.com/PraneethNyk/gramsetu-ai/actions/workflows/role-live.yml) stop at the real Google account screen without entering personal credentials.

The isolated release tests use simulated identities and model responses. A [separate live plan check](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52561850053) verified one synthetic Wanaparthy request using Sarvam 105B. It matched House help for two hours at 09:00 IST the next day. A production setup requires a valid client ID, approved origin and authorized API credits. Do not share passwords or keys in a message or public repository.

**Google sign-in**

1. In [Google Auth Platform](https://console.cloud.google.com/auth/clients), select the correct project. Set the app branding, support contact and audience. For a limited testing audience add the intended Google accounts there.
2. Create an OAuth client of type **Web application**. Add this exact **Authorized JavaScript origin** without a path or trailing slash. The Android Provider launcher and [Provider web app](https://gramsetu-ai-customer-pilot.onrender.com/provider.html) use the same sign-in site.

```text
https://gramsetu-ai-customer-pilot.onrender.com
```

3. Copy the public client ID ending in `.apps.googleusercontent.com` into Admin → **Account settings → Sign-in & Sarvam settings → Google OAuth · Web client ID**. Save. Never enter a client secret. Admin continues using the owner password.
4. Reopen Customer and Provider. Select **Sign in with Google**. For each new role, the next screen confirms Google and accepts a mobile number with or without +91. Tap **Finish sign-in**. Returning users go directly back to the current activity. If connectivity drops after sign-in, tap **Try again** to load the account. New registrations use Google once configured. People with an earlier email account can choose **Use an existing password**. A Google identity stays separate from an earlier email account with the same address. Use the original method to retrieve previous bookings.
5. Mobile numbers are format-checked. Email/password accounts do not establish mailbox ownership. Google sign-in verifies the Google identity. No SMS verification is performed.

**Sarvam AI**

1. On the same Admin page, configure a key from your private [Sarvam dashboard](https://dashboard.sarvam.ai/) only if you intend to consume credits. Select a shared daily request limit, acknowledge possible charges and save. The default is 12 attempts across the marketplace per Indian calendar day. One voice interaction can use several requests. This is a call count, not a rupee cap.
2. Sign in as Customer. On the first AI action, choose **Allow for this session** or **Continue without Sarvam** inside the page. The choice covers questions, work summaries, voice and playback in that tab. Use **Account → Sarvam AI · privacy** to change it. Signing out resets it. Your browser controls microphone permission separately. Say a task in Telugu, Hindi or English. Use **Stop recording** to transcribe it or **Discard recording** to cancel. Speech recognition uses Saaras v4. Review the transcript or type a request, then select **Plan request**. Sarvam 105B suggests a service, quantity, date and time. Check any defaults and the cart date. The marketplace determines availability and prices. The read-aloud option uses Bulbul v3. Review suggestions and prices before sending. No AI output authorizes a booking or a payment.
3. In **Learn & jobs**, choose a path such as SSC, UPSC, banking, railways or school. Review official links and practice resources. The server looks for notices on selected source pages. If a page is unavailable, follow the official link directly. A retrieved title does not establish that applications are still open.
4. Keep names, numbers, addresses, health details, OTPs and banking details out of speech and prompts. Disconnect Sarvam from Admin to remove the saved key. With AI off, use typed search, built-in help and available device voice features. There is no outbound automated phone agent.

### 5. What is included and how to verify it

The ZIP contains three test-signed APKs, the current web source and built assets, Render blueprint, checks and the snapshot script. APKs open the web apps in a browser or Custom Tab. Internet and an installed browser are required. These are pilot packages. A new build signed with a different certificate cannot replace an existing installation in place. Preserve any old offline records before removing an older app. Use a retained private signing key for store releases.

Use Node 24 from the extracted directory. Run the following checks in a clean development shell without deployment credentials. No third-party accounts are required.

```bash
(cd "three APKs" && sha256sum -c SHA256SUMS.txt)
node web-test/build-web.cjs --check
node web-test/private/check.cjs
npm install --prefix qa-tools --ignore-scripts --no-audit --no-fund playwright@1.56.1
NODE_PATH="$PWD/qa-tools/node_modules" node web-test/verify.cjs
NODE_PATH="$PWD/qa-tools/node_modules" node web-test/google-ui.cjs
python3 -m venv .selenium
source .selenium/bin/activate
python -m pip install 'selenium==4.33.0'
GS_DRIVER="$(command -v chromedriver)" NODE_PATH="$PWD/qa-tools/node_modules" node web-test/selenium.cjs
deactivate
node web-test/published.cjs
```

The browser checks use Linux Chrome at `/usr/bin/google-chrome` and OpenSSL for temporary loopback HTTPS. The last check contacts the public sites while signed out. Only the isolated checks create accounts and bookings. A mobile browser viewport is a layout check. It cannot establish physical-device audio quality or user satisfaction.

Use a ChromeDriver matching your installed Chrome. The [Selenium run](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52561849908) checked the ₹300 practice flow and a separate ₹480 order in an isolated PostgreSQL database. It did not send work to a live provider.

**How the system is built**

1. `web-test/src/core.js` defines the service catalogue, village graph, schedule checks, quantities, payment stages and role-filtered views. `src/app.js`, `portal.js` and `src/orders.js` render the three journeys.
2. `web-test/build-web.cjs` assembles each role page. Customer includes the local postal data and map tools. After modifying browser sources run `node web-test/build-web.cjs` and commit the generated HTML with the source.
3. The public site serves separate Customer and Provider interfaces on one Google origin. The original Provider link directs new sessions to the Provider page. The Admin service hosts the owner UI and the shared API. `private/operator.cjs` limits allowed browser origins. `private/auth.cjs` and `private/google.cjs` issue role-scoped sessions. The session cookie for Admin is HTTP-only. The other roles keep their session identifiers in browser session storage.
4. `private/market.cjs` checks the authenticated role and command. `private/store.cjs` stores accounts, sessions, encrypted integration settings, quota counters and indexed places, provider listings, bookings and task leases in PostgreSQL. Each write checks the current state under the revision lock. Recent repeated commands reuse their result. In-memory SQLite is for automated checks.
5. `connect.js` fetches changed views. An Admin browser has no relay duties. `private/assistant.cjs` mediates external model calls. Voice call signalling is transient. Browser-to-browser audio can fail on restrictive networks without a TURN relay. Messages remain an alternative.
6. `web-launchers/build.sh` rebuilds Android launchers with Android SDK 35, build tools, Java, OpenSSL, zip and an SVG renderer. It uses temporary signing material. Run the build on a private development machine and check signatures with `apksigner verify`.
7. The existing Render services deploy manually. Deploy the shared API before changing clients, using the same tested commit. Preserve environment settings. The blueprint describes the existing Admin database connection. Do not create a duplicate service by applying it as a new stack. Run the signed-out check against the exact client release.

### 6. Database deadline and recovery

The Singapore free database expires **28 January 2027 at 1:30 am IST**. Move to an approved durable database **by 27 January**. No paid upgrade is configured. Free instances can sleep, and an archive of source code contains no live records. Keep private backups on a suitable schedule before gathering real personal data.

1. Use PostgreSQL **16** client tools matching the database, on a trusted Linux machine with an encrypted private drive. Obtain host, database and user from the private Render dashboard. For external access temporarily allow only your own public IP as a single address, then remove it immediately after the export. The database starts with external access closed. Never allow all addresses.
2. Set `PGHOST`, `PGUSER`, `PGDATABASE` and `PGPORT` for that server in your local shell. Enter the database password at the PostgreSQL prompt. The script enforces TLS hostname checks on external hosts. If required set `PGSSLROOTCERT` to a trusted CA bundle.
3. Pause new work during the final move. Export to an absolute, new path outside this repository on encrypted storage. Treat the dump as sensitive customer data. The archive format itself is unencrypted.
4. Select an **empty** replacement database in the environment. Run the restore with the same trusted dump. The restore reports the marketplace revision, account count and session count. Expect zero restored sessions.

```bash
bash ops/snapshot.sh export /private-volume/gramsetu-20270127.dump
# Change the PostgreSQL environment to point to the empty replacement first.
bash ops/snapshot.sh restore /private-volume/gramsetu-20270127.dump
```

5. Check counts, owner login, one consented booking and role visibility before reopening. Preserve the existing private settings encryption key `GS_TEAM_SECRET` separately. Change the Admin database binding and matching blueprint under owner control. Never commit a database URL. Verify the new target before retiring the old one. A lost encryption key prevents reading saved integrations.

### 7. Operational scope

Start with a small area and verified providers. Track availability, unfilled requests, completed work, disputes and actual repeat use before expanding. Rates are set by providers. The system records a per-service cash settlement. It does not collect subscriptions, run payroll or process UPI.

For a broader release, establish account recovery and verified contact ownership, staff multi-factor protection, privacy and deletion processes, reliable database backups, call relay coverage, monitoring, payment reconciliation and production Android signing. Split the single marketplace record into indexed tables before high-volume or multi-region use. No real-user results or authenticated model calls are claimed here.

**References** · [Google Identity Services](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid) · [Sarvam API](https://docs.sarvam.ai/) · [Render free services](https://render.com/docs/free) · [Render PostgreSQL backup](https://render.com/docs/postgresql-backups) · Postal suggestions from [GeoNames](https://www.geonames.org/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
