# GramSetu AI · Pilot handoff

## GramSetu pilot · Web access and Android

| Open the website | Android browser launcher |
| --- | --- |
| [Admin](https://gramsetu-ai-customer-pilot.onrender.com/admin.html) | [GramSetu-Admin-Web.apk](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/Web/GramSetu-Admin-Web.apk) |
| [Provider](https://gramsetu-ai-customer-pilot.onrender.com/provider.html) | [GramSetu-Provider-Web.apk](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/Web/GramSetu-Provider-Web.apk) |
| [Customer](https://gramsetu-ai-customer-pilot.onrender.com/) | [GramSetu-Customer-Web.apk](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/Web/GramSetu-Customer-Web.apk) |

[Full pilot ZIP, sources, tests and installers](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/GramSetu-Full-Pilot.zip) · [Browser and authentication tests](https://github.com/PraneethNyk/gramsetu-ai/actions/workflows/role-links.yml) · [Download verification](https://github.com/PraneethNyk/gramsetu-ai/actions/workflows/role-archive.yml)

### Start a connected test

1. Open **Admin** on the laptop in the browser profile where you keep test bookings. The start page checks the service and retries temporary 503 errors. When the private site opens, use the Google account approved for Admin. Until Google is enabled, the site instead asks for the approved email and the Admin website password from the private Render environment. Enter a 10-digit Indian mobile number to finish signing in.
2. Keep the Admin window open. Under **Access**, wait for web pairing to be ready. Open **Provider** on your phone. Sign in with the approved account, using the Provider site's own password only if the fallback form is shown. Enter the mobile number. Provider connects to the one active Admin automatically. No pairing code is needed for the web clients.
3. Choose **Access → Copy invite link** in Admin. Send the link privately to your consenting tester. The plain Customer website allows browsing. The private link enables booking. Use **Replace link** to revoke existing customer invitations and sign out testers.
4. In Customer, choose a village with available providers, for example the optional Wanaparthy sample, then request House help. Check the scope in Provider, reply and accept. In Customer, confirm the quote. Compare the job on all three screens. Use invented test names and addresses. No funds move.
5. Sign out of staff websites on shared devices. Keep the original browser profile and avoid clearing its storage. The active Admin device stores the pilot group, including its booking history. A different Admin profile starts a separate group.

### If a service is unavailable

- The two staff start links above are static pages. They wait for the private sites to wake before redirecting. If a 503 appears after a redirect, reopen the start link. The free service can pause or restart.
- Keep exactly one Admin tab open, preferably on a laptop. If the connection is lost, open **Access → Reconnect**. The relay will also retry automatically. After a server restart or sign-in expiry you may need to sign in again. Keep the same browser profile.
- If the Provider desk is still waiting, start Admin first. Check that both staff sites are using the same pilot configuration. The Provider service connects to one active web Admin. Old Android-only groups use their original direct connection.
- Direct device networking is optional for the web booking flow. Audio calls still require working WebRTC and microphone permission. Mobile numbers are format-checked and held in the staff session, without SMS ownership verification. Keep all customer data synthetic.

### Which Android files to use

For the new sign-in flow use the **Web** APKs inside **three APKs/Web** or open the links in Chrome. These test-signed launchers use your default browser, request no device permissions, and can coexist with the standalone apps. The three standalone APKs and the matching local HTML in the ZIP are retained for compatibility. They still use direct networking and legacy pairing. Do not uninstall your original Admin or clear its data if you have a previous test group.

### What this release verifies

The browser test runs isolated HTTPS copies with direct connections blocked. It exercises a simulated Google callback, required mobile profiles, temporary 503s, automatic staff connection, a private customer link, quote confirmation, reload and logout. A separate verifier test uses locally signed identity fixtures. Live smoke checks use public pages and signed-out requests only. A successful test run does not establish a real Google, Sarvam or SMS authentication event.

The mobile and web interfaces support English, Telugu and Hindi. The staff welcome and account setup forms are currently in English. In-app voice can use device services. No paid Sarvam or telephony calls are part of the staff sign-in test.

## Owner deployment notes

The shared HTTPS mailbox runs as part of the existing private Admin service. An authenticated Admin tab holds an outbound long poll. The server validates the host cookie, origin and length limits before it forwards any queued requests. The tab runs the existing access checks and booking state machine. A Provider session requests a connection over the private server-to-server route. Pending relay traffic stays in memory and is discarded on timeout. The browser's Admin store remains the source of truth. Use the test with a single trusted provider operator.

### Google and staff access

1. Create a **Web application** OAuth client in [Google Auth Platform](https://console.cloud.google.com/auth/clients). Set up the consent screen for testing using the approved account. Use the official [Google setup guide](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid).
2. Authorize these JavaScript origins exactly, without a trailing slash or path.

   - `https://gramsetu-ai-admin-private.onrender.com`
   - `https://gramsetu-ai-provider-private.onrender.com`

3. Set `GOOGLE_CLIENT_ID` on both staff services in Render and redeploy them. The browser uses the Google Identity Services callback. No OAuth client secret or redirect URI is required for this implementation. Keep the customer static site separate.
4. `GS_OPERATOR_EMAIL_SHA256` must match the SHA-256 of the approved lowercase email after trimming whitespace. It is configured independently for each role. The allowlist digest belongs in the private service settings. Keep the existing `GS_TEAM_SECRET` identical on both role services and the two `GS_OPERATOR_PASS` values separate. Never publish these settings. The website password fallback is disabled when the Google client is configured.
5. Sign in once on each private origin. Verify that the approved Google account reaches the mobile form, an unapproved account cannot open the desk, and a valid staff profile is needed before orders appear. The staff session lasts up to 12 hours or until a service restart.

The verifier fetches Google's signing keys, checks signature, issuer, audience, time limits, a one-time nonce, verified Google-managed email and the role allowlist. The mobile number is required contact information. It is never used by itself to authorise an operator.

### Reproduce the tests

Use Node 24, OpenSSL, unzip and Chrome. From the repository or extracted ZIP root run the following commands.

```bash
node web-test/private/check.cjs
node web-test/build-web.cjs --check
mkdir -p qa
unzip -p 'three APKs/GramSetu-Role-Kit.zip' package.json > qa/package.json
unzip -p 'three APKs/GramSetu-Role-Kit.zip' package-lock.json > qa/package-lock.json
npm ci --ignore-scripts --prefix qa
NODE_PATH="$PWD/qa/node_modules" node web-test/verify.cjs
node web-test/published.cjs
(cd 'three APKs' && sha256sum -c SHA256SUMS.txt)
(cd 'three APKs/Web' && sha256sum -c SHA256SUMS.txt)
```

The browser tests use Chrome at `/usr/bin/google-chrome`. The build script reconstructs the web interfaces from the signed kit plus the web transport and Access screen. The static deploy publishes only the customer UI and the two readiness pages. Do not serve the ZIP folder as a public website. Each staff deployment uses the private gateway in `web-test/private/operator.cjs` with its own role. The only URLs that accept real staff credentials are the private staff origins.
