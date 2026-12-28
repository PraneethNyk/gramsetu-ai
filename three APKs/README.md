### Three-app test release

[**Download all three APKs, source and tests**](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/GramSetu-Full-Pilot.zip) · [Start here](README.md) · [Signature and booking tests](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52326384630) · [Android 11 emulator](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52326866836)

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

[Read the test steps](README.md) · [Review the cross-device test](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52328284088) · [Source](../role-pilot)

# GramSetu AI · Getting the pilot running

## Start here

Use one laptop or phone as the **Admin** for this test. Keep it online and in the foreground. Each new Admin installation creates a separate test group. Keep using the same one to see the same orders. A simple setup is Admin on a laptop, Provider on your phone and Customer on the tester’s phone.

1. Launch **GramSetu Admin** on your own device or open the local `admin.html` file in current Chrome. Wait for **Connected** and open **Access**. Keep the Admin browser tab open in a visible window during the test.
2. Choose **New one-use code** in the Provider section. Enter that code in **GramSetu Provider** within five minutes. Its session lasts 12 hours. Keep the provider code private. One trusted operator handles all sample teams.
3. Share only **GramSetu Customer** and the customer invite from **Access**. The tester can browse immediately and enter the invite at checkout. An invite opens a fresh customer session per device. Stay in that session to return to existing orders.
4. The optional **Wanaparthy** sample has test inventory. You can select another location, request coverage and enable the village in Admin. Travel rules and availability determine whether a booking can go through.
5. Get consent before filming. For an unassisted test, let the participant explore without explaining the steps below. Use invented names and landmarks. Do not call real health workers or emergency numbers for testing.

## Scripted engineering check

- Choose **House help**, specify the floors, mopping and utensils, then ask about conditions before booking. Check that Provider sees the scope and cannot see the landmark yet.
- Reply privately, revise the total and time, and return to Customer to approve. Try a private audio call with both screens open. No worker number is displayed. Calls use a direct connection which can disclose network addresses. If the connection fails, try a less restrictive network or send a message.
- Progress through departure, start and finish in Provider. The customer checks the result and records a payment after approval. For cash, Provider acknowledges receipt. For an external reference, Admin matches the payment and records the provider payout. Verify the amount in the ledger. This pilot moves no funds.
- Order 12 fertilizer bags and choose a later tractor slot. Two sample trips appear. Confirm both requests, then have the seller mark the goods ready before dispatch. The trip capacity is a pilot assumption.
- In Provider, open **My services** to apply, set coverage and availability. In Admin, approve the listing and verify that a customer sees it only in the allowed area.
- Use **Learn & jobs** to read an application guide, follow the original notice, open the application portal and practise. Check eligibility, closing dates and corrections directly with the authority. When a website blocks retrieval the direct portal links remain usable.

## Limits and privacy

The downloadable clients sync with the active Admin device through WebRTC. They use a public PeerJS signalling service and a STUN server to establish the connection. Some firewalls and mobile networks prevent this. The test has no guaranteed relay. Host data is in the local Admin profile. Closing the host disconnects the clients, and clearing its data loses the pilot group. Use sample data only.

The separate server package offers an online HTTP mode with its own store and sessions. Keep hosted clients in one hosted test, and standalone clients in one device-hosted test. The standalone clients have built-in guidance, device speech and private audio. Server-side Sarvam chat and outbound calls require their own authenticated setup and permissions. A local summary is not a Sarvam response.

Android 8 or newer and a recent Android System WebView are required. The APKs are test-signed and have separate package identifiers. A future test build might require uninstalling a previous build signed with a different test key. Uninstalling clears that app’s local session and can remove Admin data. Check the SHA-256 file before installing.
