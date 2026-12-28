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

### Three-app test release

[**Download all three APKs, source and tests**](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/GramSetu-Full-Pilot.zip) · [Start here](README.md) · [Signature and booking tests](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52326384630) · [Android 11 emulator](https://github.com/PraneethNyk/gramsetu-ai/actions/runs/52326866836)

| Role | Android installer | Web client |
| --- | --- | --- |
| Customer | [GramSetu-Customer.apk](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/GramSetu-Customer.apk) | [Open the public customer test](https://raw.githack.com/PraneethNyk/gramsetu-ai/main/web-test/customer.html) |
| Provider | [GramSetu-Provider.apk](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/GramSetu-Provider.apk) | [Download provider.html](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/web-test/provider.html) |
| Admin | [GramSetu-Admin.apk](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/GramSetu-Admin.apk) | [Download admin.html](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/web-test/admin.html) |

Open the Admin app on your laptop or phone and leave it connected. Open **Access**. Give the tester only the Customer link and customer invite. Pair the separate Provider app using the one-use provider code. To use an operator web file, save it locally and open it in Chrome. If your browser displays source code, extract the files from the [web kit](https://raw.githubusercontent.com/PraneethNyk/gramsetu-ai/main/three%20APKs/GramSetu-Role-Kit.zip) and open the matching page in `dist`.

The downloadable pilot runs on a single owner's Admin device. Operator software can be downloaded publicly. Your test data and the codes for your active test stay under your control. A second Admin installation starts a separate workspace. The public customer page uses a third-party preview CDN. Use a private browser window, sample details and a disposable invite. Keep provider and admin codes out of the customer page.

There are 38 catalogue entries across farm work, home help, construction, repairs, solar, fertilizer and local skills. A separate guidance section covers study and jobs. Test-only rates and receipts apply. No real funds are transferred. In-app calls and guidance work independently of the optional server-side Sarvam configuration.
