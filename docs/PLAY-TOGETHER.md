# Play Together · build outline

## What players see

| Activity | Host action | Guest action |
| --- | --- | --- |
| Trainer match | Play with Friends opens Share an Invite, then Start Playing when the required seats join | Join Game |
| Instructor and student | Start a Lesson | Join Lesson |
| Billiards Play | Invite Players inside the selected game | Join Game under the game name |

The regular Trainer and Billiards Play allow hosting without a tester link or account prompt. A game invite or QR opens its join screen directly. Each game has an unlisted encrypted invitation and a 12-hour public relay lease. Public and legacy tester paths are separate. The private tester launch link still opens the host menu once and uses its original relay and expiry. Public relay traffic uses the existing Firebase project's shared quotas.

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
- The pilot uses Realtime Database as the primary and Cloud Firestore as a warm standby on the same Firebase Spark project. Anonymous device credentials are created and refreshed by the app. No Ably, Cloudflare, additional sign-in, billing, or player configuration is needed.
- The standby checks for traffic periodically but does not mirror healthy primary writes. An authenticated peer that loses the primary can move the room to standby automatically. Both databases can still be affected by a wider Google or Firebase Auth failure. Neither anonymous identities nor separate rooms multiply the publisher's quota.
- Require agreement between the devices before committing new shared state or transferring authority. A planned leave can hand off. If a partition doesn't leave enough devices to safely pick a host, keep the last confirmed save and wait. Never quietly run two versions of the score.
- Existing Play games still use their own scoring/rules and disclose only the invited seat's private view. Match/lesson handoff is not a grant to reveal the private state of a Play game.

## Pilot acceptance

1. QR and text share the same compact address. Fresh, continued and rejoin flows have distinct labels and semantics.
2. Up to twelve devices join a Trainer match, take turns, and keep the same settled positions and score. Larger matches use the relay instead of opening a full direct mesh. Lesson controls pass and return without changing the group's host. Billiards Play uses precise game/seat invites.
3. Drop a primary connection during play. The backup and direct paths preserve the confirmed save. Step out as host, or disconnect it, and check that rejoin restores the reserved seat without restarting.
4. Exercise a disconnected/partitioned case and a denied invite. Cue Play retries on return to the app or network; an active status can offer Reconnect. A reload in the same tab can resume the last unended seat. Default UI does not ask for a provider account. Never embed a cloud administrator key in the app.
5. Before a public release, configure real free services and test the same flows on actual phones/tablets/computers across cellular, Wi-Fi and wired connections. The local pilot does not count as that field test.

## One-time publisher setup and live verification

1. Enable Firebase anonymous authentication and create a dedicated Realtime Database and Cloud Firestore Standard database on the Spark plan. Put only the public web configuration in `live-together-config.js`.
2. Run `deploy/play-together/make-pilot-rules.py` with a private destination outside the repository. Apply the separate `rules.json` and `firestore.rules` outputs to their respective databases. Share the generated launch link only with the intended test host. The rules scope the standby to expiring pilot rooms and bound per-connection mailbox size. The dormant Ably issuer is not needed or enabled for this pilot.
3. Test primary-only, backup-only and direct-only. Exercise late rejoin, disconnect while a shot is settling, confirmation with an even split, revoked invites, and whether installed app links open on each platform. A short invite already works with the app's web version without a separate download. Do not promise that a native app intercepts links until that platform is configured and tested.
4. Measure real provider usage and test quota errors before public release. The relay mailboxes are bounded per-connection rings, but old rooms still need a verified publisher-side cleanup plan. Firestore standby is subject to daily read and write limits. A paused group retains the last confirmed table. With two seats, a planned host exit can hand off while both are present, but one remaining device cannot safely approve an unexpected takeover alone. Four-seat groups require three votes and twelve-seat groups require seven. Play seat invites don't transfer the host's full game or hidden cards.
5. Run `python scripts/build-offline-assets.py` after changing the public config. Run real device tests on cellular, Wi-Fi, and a wired viewer before enabling the feature for public users.

### Local validation

`node --test tests/play-together.test.cjs` checks invite cryptography, vote rules, and the backup-pass scope. `tests/play-together.browser.cjs` uses two local test channels for primary/backup with separate browser profiles. Use `CHROMIUM_EXECUTABLE_PATH` for local Chromium and optional `BILLIARDS_QR_TEST_DECODER` for an actual QR payload readback. The local test is not a live Firebase, Ably, or carrier-network verification.

The browser suite covers fresh Match/Lesson invitations, QR payload readback, a simulated shared shot, four-device checkpoint agreement, primary loss, planned handoff, same-seat rejoin, lesson control transfer and a private Poker choice. The direct data path uses a simulated WebRTC channel. The live provider check is separate: `CUE_PLAY_TEST_STANDBY=1 CUE_PLAY_PILOT_LINK_FILE=/private/link.txt node tests/play-cue-firebase-live.cjs`. It removes one client’s primary access while leaving the other client and the real Firestore service connected. This is not a physical phone/tablet test.

## Cue Play indicator in Trainer

Cue Play is the player-facing name. There is no session indicator during solo practice. When a session is active, the same status area appears in the 2D and 3D Trainer near the right of the Billiards Trainer title. On narrow screens it moves immediately below the top toolbar to keep it readable.

- Lesson: show the current role and who has control. The instructor can use Pass Control or Take Control from the status area, without changing who hosts the connection.
- Match: show Your shot or the name of the player up next. This follows the confirmed turn, not the local animation.
- Billiards Play: show the active game and current player while the Play session stays connected in another view on the same app origin. Only the game name and turn status are shared between views. A saved or ended game doesn't produce an active indicator. If the Play view closes, its indicator clears rather than claiming play is still connected.

## Single field-test handoff

No sample guest panel is part of the build. A host opens Cue Play with room access, then shares an invite to play with friends, starts a lesson, or invites a seat from an existing Billiards Play game. Larger groups are set through Invite Settings before anyone joins. Every new QR and share link uses the normal Trainer shell, and then routes privately to the correct game or lesson. Legacy short links redirect to that same entry. The panel is compact, start and back actions stay on-screen, and tapping outside hides it without leaving. Take Control is a small toolbar button, separate from the session details.

Do the code and service verification before asking the owner to test. The owner tests one version, using an actual phone and tablet for match, lesson, and Play guest flows. A simulated outage does not verify the live backup provider.
