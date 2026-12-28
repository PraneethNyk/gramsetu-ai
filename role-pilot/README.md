# GramSetu AI • role pilot

Run on Node 24 with npm. The source kit includes all three user interfaces. Use only fictional data.

```sh
npm install --ignore-scripts
node build.js --refresh
npm test
```

Set a private, random uppercase alphanumeric GS_ADMIN_CODE of 20–80 characters in the server environment. Run `npm start`. Open `http://localhost:8080/customer`, `/provider` and `/admin` in separate tabs. Use the admin code to enter the owner desk. Select Access to copy the tester invite or create a one-use provider code. No code is committed to Git. The hosted service defaults to SQLite on a single machine. A REDIS_URL can be configured for a shared test store.

For a test without a server, open the standalone dist/admin.html on a laptop, keep the tab online, and share its customer code and separate provider pairing code. The other two standalone files connect directly to that admin tab through WebRTC with a public PeerJS signalling server. Use one Admin instance. Its state stays in the host browser. Replacing the invite signs out customers. Provider pairing lasts five minutes and creates a 12-hour session. Test device speech and private in-app audio separately. Data connections and direct audio can fail on restricted networks.

Services, rates and provider profiles are illustrative. Ask about the conditions, receive a quote, accept it, review work, then record payment. No banking action is executed. Phone numbers never appear in the customer job. Automated calls require explicit consent, operator configuration and an allowlist. A mock never counts as a live Sarvam call.

The postal data is from GeoNames under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Check the included attribution and the fflate licence in vendor. Map data © OpenStreetMap contributors.
