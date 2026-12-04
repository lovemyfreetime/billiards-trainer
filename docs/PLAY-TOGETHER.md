# Play Together · build outline

## What players see

| Activity | Host action | Guest action |
| --- | --- | --- |
| Trainer match | Play a Match, then Start Match when the required seats join | Join Match |
| Instructor and student | Start a Lesson | Join Lesson |
| Billiards Play | Invite Players inside the selected game | Join [game name] |

Use one invite sheet. Show QR for nearby players. Share Invite pre-fills the message and short first-party link for text, mail or another app. Copy Invite is the fallback. Guests see the invitation before accepting. No per-player login, provider setup, separate PC software, manual network switching, or typed code.

| Activity | New text | Saved continuation text |
| --- | --- | --- |
| Match | Want to play a match? | Ready to continue our match? |
| Lesson | Would you like a billiards lesson? | Ready to continue our lesson? |
| Billiards Play | Join our game of [game name]. | Want to pick up our game of [game name]? |

Continue restores a saved table and score. Rejoin returns to the same seat in the active match. Passing lesson control is separate from who keeps the session connected. Leave is reversible. End for Everyone is the destructive action and asks for confirmation.

## Transport and ownership

- One random, short invite capability and stable match identity, with the host and seat identities stored on their devices. No layout, cloud account, relay hostname or third-party shortener in the text. The same link is used in the QR.
- Match data lives on the participating devices. A shot command starts local animation. Confirmed settled positions, score and turn correct any simulation differences. A sequenced, signed checkpoint prevents duplicates and makes rejoin independent of the original host.
- Try peer-to-peer using each device's existing connection. Forward valid packets to the other peers without waiting for animation. Same-network, mixed cellular and Wi-Fi, and wired viewers all use the same join workflow. Bluetooth discovery and fully offline first pairing are separate optional integrations, not required for the pilot.
- Use Firebase Spark as the primary, app-owned signaling and compact-event service, with reusable anonymous device authentication. Use Ably Free as an independent backup, with room-scoped passes issued by a small independently hosted function. Cloudflare is not required by the new path. The app owner configures the free services once; players do not. Do not link billing or auto-upgrade.
- Prepare the backup when joining a match, with no dependency on Firebase for access. Direct-only traffic consumes no provider relay allowance. Neither anonymous sign-in nor separate logical rooms multiplies the publisher's quota.
- Require agreement between the devices before committing new shared state or transferring authority. A planned leave can hand off. If a partition doesn't leave enough devices to safely pick a host, keep the last confirmed save and wait. Never quietly run two versions of the score.
- Existing Play games still use their own scoring/rules and disclose only the invited seat's private view. Match/lesson handoff is not a grant to reveal the private state of a Play game.

## Pilot acceptance

1. QR and text share the same compact address. Fresh, continued and rejoin flows have distinct labels and semantics.
2. Four devices join a match, take turns, and keep the same settled positions and score. Lesson controls pass and return without changing the group's host. Billiards Play uses precise game/seat invites.
3. Drop a primary connection during play. The backup and direct paths preserve the confirmed save. Step out as host, or disconnect it, and check that rejoin restores the reserved seat without restarting.
4. Exercise a disconnected/partitioned case and a denied invite. Default UI must not ask for a provider account. Never embed a cloud administrator key in the app.
5. Before a public release, configure real free services and test the same flows on actual phones/tablets/computers across cellular, Wi-Fi and wired connections. The local pilot does not count as that field test.

## One-time publisher setup and live verification

1. Enable Firebase anonymous authentication and create a Realtime Database on the Spark plan. Apply `deploy/play-together/firebase.rules.json` to this dedicated database. Place only its public web API key and database URL in `live-together-config.js`.
2. Create an Ably Free app with a narrowly scoped server key for the `btg:*` namespace. Deploy the independent `deploy/play-together/netlify` directory as a free Netlify site. Set `BTG_ABLY_KEY` and `BTG_APP_ORIGINS` as function environment variables. Put only the public HTTPS `/.netlify/functions/room-pass` endpoint in the app config. Keep billing and add-ons disabled. The origin header is a browser restriction, not an abuse control; set and test an issuer request budget before public release.
3. Test primary-only, backup-only and direct-only. Exercise late rejoin, disconnect while a shot is settling, confirmation with an even split, revoked invites, and whether installed app links open on each platform. A short invite already works with the app's web version without a separate download. Do not promise that a native app intercepts links until that platform is configured and tested.
4. Measure real provider usage and test quota errors before release. The Firebase mailbox is a bounded per-connection ring, but old rooms expire locally after six hours and still need publisher-side deletion tools or rules with a verified retention plan. A paused group retains the last confirmed table. With two seats, a planned host exit can hand off while both are present, but one remaining device cannot safely approve an unexpected takeover alone. Four-seat groups require three votes; scoring and handoff cannot continue safely on two isolated devices. Play seat invites don't transfer the host's full game or hidden cards.
5. Run `python scripts/build-offline-assets.py` after changing the public config. Run real device tests on cellular, Wi-Fi, and a wired viewer before enabling the feature for public users.

### Local validation

`node --test tests/play-together.test.cjs` checks invite cryptography, vote rules, and the backup-pass scope. `tests/play-together.browser.cjs` uses two local test channels for primary/backup with separate browser profiles. Use `CHROMIUM_EXECUTABLE_PATH` for local Chromium and optional `BILLIARDS_QR_TEST_DECODER` for an actual QR payload readback. The local test is not a live Firebase, Ably, or carrier-network verification.

Tested in the local pilot: fresh Match/Lesson invitations, QR payload readback, a shared simulated pool shot, four-device checkpoint agreement, primary loss, planned handoff, unplanned host loss with three remaining seats, same-seat rejoin, lesson control transfer and a private Poker choice. The direct data path passed with a simulated WebRTC channel after both test providers stopped. This runner's real Chromium WebRTC probe did not connect. No production provider connections or physical devices were tested.

## Cue Play indicator in Trainer

Cue Play is the player-facing name. There is no session indicator during solo practice. When a session is active, the same status area appears in the 2D and 3D Trainer near the right of the Billiards Trainer title. On narrow screens it moves immediately below the top toolbar to keep it readable.

- Lesson: show the current role and who has control. The instructor can use Pass Control or Take Control from the status area, without changing who hosts the connection.
- Match: show Your shot or the name of the player up next. This follows the confirmed turn, not the local animation.
- Billiards Play: show the active game and current player while the Play session stays connected in another view on the same app origin. Only the game name and turn status are shared between views. A saved or ended game doesn't produce an active indicator. If the Play view closes, its indicator clears rather than claiming play is still connected.
