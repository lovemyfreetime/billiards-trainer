# Live Sessions

## Play and hosting

- In **Live Lesson** or **Casual Match**, the host uses their own Cloudflare Workers relay from the start. The link or QR identifies that relay and carries an unguessable room capability in its URL fragment. Ordinary guests just open the invite. They don’t need a Cloudflare account, PC, or extra software. Internet play doesn’t require shared Wi-Fi.
- A connected device keeps a local copy of its last settled table. When a direct WebRTC channel works, the Trainer also copies the table, score and turn to the other phone over that channel. A guest who has already connected their own relay can take over automatically if the host leaves. The two phones exchange a private return path in advance. The original relay doesn’t receive the handoff message or save.
- A normal handoff can be started with **Leave & hand off** after the backup phone acknowledges the current save. Unexpected departure uses a grace period and the last settled checkpoint. A shot that never finished isn’t resumed mid-animation. If no direct route or prepared successor exists, don’t silently transfer through a relay. Keep the last available save for **Resume Saved Live Session**.
- **Rejoin Live Session** on the same device/browser returns the guest to the existing seat, or takes the original host to their reserved seat after a handoff. Same-room restart uses the existing relay and invite. Rejoin depends on the session still being available. Relay rooms expire after four hours, and a saved game remains the fallback. **End Session** is separate from stepping out.
- **Billiards Play** uses the host's own relay for seat invites. Guests retain only their seat-filtered view. Its private card/role engine stays with the original host. Automatic table handoff applies to the two-device Trainer Lesson and Match, not hidden-state Play games. Existing offline LAN play is separate and unchanged.

## One-time publisher setup before live use

1. Use a publisher hostname you control. Cloudflare public OAuth requires a verified domain. For the public PKCE client, register the deployed URL ending in `/live-connect.html` as the exact redirect and allow the app’s origin. Use Authorization Code with S256 PKCE, no client secret. Select scopes `account-settings.read`, `workers-platform.read` and `workers-platform.write` after verifying their availability in the provider dashboard.
2. Set only that client’s public ID in `live-session-config.js`. Keep it empty until registered. There is no shared production gameplay relay. Don’t add development loopback configuration, account IDs or tokens to the distributed app.
3. **Connect Cloudflare** opens provider consent. Choose the host’s own Workers Free account. The app provisions the dedicated SQLite Durable Object relay in the selected account and enables its `workers.dev` route after consent. Setup does not create or upgrade plans, edit subscriptions, or set billing details. It does not enroll first-time Cloudflare users without their participation. No Cloudflare OAuth credentials are saved in the app. Private room and seat capabilities stay on the participating devices. The browser API flow must be exercised against Cloudflare with the registered publisher before release.
4. Verify a real Android phone and iPhone on different internet connections. Decoding a QR, relaying a shot, negotiating a direct data channel, and using the successor’s separate hosted relay all need live verification. Simulate a planned departure, unexpected shutdown, unavailable direct route, and separate relay outage. Don’t release a device build on the strength of the local fixtures alone.

Cloudflare counts relay use under the account that owns the Worker. The app does not share allowances, change billing, or switch accounts in response to quota exhaustion. The Worker accepts the app origin, holds an expiring room claim, and forwards encrypted payloads when a direct route isn’t available. It doesn’t keep game state. The guest should share its invite only with the intended player.

## Verification commands

```sh
node --test tests/live-sessions.test.cjs tests/play-input.test.cjs tests/play-engine.test.cjs tests/play-catalog.test.cjs local-host/test.cjs
CHROMIUM_EXECUTABLE_PATH=/path/to/chromium node tests/live-host-relay.browser.cjs
CHROMIUM_EXECUTABLE_PATH=/path/to/chromium node tests/live-sessions.browser.cjs
BILLIARDS_HANDOFF_ONLY=1 BILLIARDS_ABRUPT_HANDOFF=1 CHROMIUM_EXECUTABLE_PATH=/path/to/chromium node tests/live-sessions.browser.cjs
python scripts/build-offline-assets.py --check
```

The browser test uses independent touch-enabled Chromium profiles and loopback relays with the deployed room routing class. Its handoff tests simulate only the direct data-channel leg and use distinct real WebSocket relay fixtures before and after takeover. They exercise returning guests and the original host's reserved seat. The Cloudflare-consent test mocks provider endpoints and checks request routing and token handling. Set `BILLIARDS_QR_TEST_DECODER` to a local jsQR UMD build to check the actual QR pixels. Set `BILLIARDS_USAGE=1` to print local relay application-frame counts and bytes for a two-shot match segment. This is not measured Cloudflare usage. Neither fixture verifies carrier connectivity or a live Cloudflare deployment.
