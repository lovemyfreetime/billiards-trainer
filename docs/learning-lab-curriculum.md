# Learning Lab curriculum source and verification notes

The public curriculum is 17 lessons with 38 starts and 45 demonstrated strokes, spanning all existing Learning Lab areas. It is a curated replacement, not a title-only reorganization. Legacy source data and adaptations remain in the repository as research inputs and are not served as playable lesson cards. The local source-diagram archive is retained separately. Original source identifiers in each card refer back to the archived diagrams, not to a new page numbering scheme.

## What was checked

- Read each retained original for its objective, table ball count, target order, scoring area and required cushion route. Recovered balls and zones from the diagrams rather than inferring a skill from the old card title.
- Replayed each retained start and sequence in the Trainer's default pool model. The next shot starts from the prior shot's actual final ball positions. Cushions, first contact, called pockets, scratches, and leave zones are scored where the drill requires them.
- Authored arrows and cushion marks from the verified trajectories, while scoring zone boundaries come from the source targets. Small adaptations include normalized ball-center and pocket-jaw fit and reference stroke settings checked in the Trainer, not claimed as original numeric stroke settings.
- Shot sequences are not starting-position buttons. A sequence advances on a successful shot without resetting or repositioning balls. Changing starts deliberately resets the table. Undo and redo use the same shot history as normal play.
- The archived 976-card edition has not been certified. Unverified exercises are preserved in the original archive and omitted from the playable list. A potted first ball is not proof of a multi-shot drill. The older PDF still describes that archived edition.
- Original artistic setups needing unsupported props, uncertain objectives or outcomes the Trainer could not reproduce were left out rather than published as approximations.

## Sources and retained starts

| Lesson | Learning Lab area | Starts | Original diagram references |
| --- | --- | ---: | --- |
| Deliver the Cue Straight | Stroke & Spin | 3 | US Pool Coaching 1 p.1 |
| Roll to a Finish Box | Stroke & Spin | 2 | US Pool Coaching 8 p.2 |
| Stop, Follow, Draw | Stroke & Spin | 3 | US Pool Coaching 352 p.1, US Pool Coaching 353 p.1, US Pool Coaching 354 p.1 |
| Reach Over a Blocker | Rail & Escape | 2 | Academy 2 1 p.1 |
| Bank the 1 to the Side | Rail & Escape | 1 | Academy 1 200 p.1 |
| Kick Across the Table | Rail & Escape | 3 | Academy 1 65 p.1 |
| The Natural Two-Rail Return | Rail & Escape | 2 | Academy 2 75 p.1, Academy 2 75 p.2, Academy 2 76 p.1, Academy 2 76 p.2 |
| Kick the 3, Close on the 8 | Rail & Escape | 1 | Academy 1 205 p.1 |
| Leave It Safe | Rail & Escape | 1 | Academy 2 196 p.1 |
| Close the Rack in Order | Closing & Runouts | 4 | US Pool Coaching 390 p.1, US Pool Coaching 395 p.1 |
| Read the Cut | Pocket Lines | 8 | Aiming Protractor 20 p.1, Aiming Protractor 2 p.1, Aiming Protractor 5 p.1, Aiming Protractor 1 p.1, Aiming Protractor 6 p.1, Aiming Protractor 3 p.1, Aiming Protractor 19 p.1, Aiming Protractor 8 p.1 |
| Place for the 9 | Pocket Lines | 3 | Aiming Protractor 113 p.1, Aiming Protractor 129 p.1, Aiming Protractor 145 p.1 |
| Two Corners in One Stroke | Flash & Flair | 1 | Academy 1 244 p.1 |
| Cross-Table Bank Challenge | Flash & Flair | 1 | 120 TrickShots 74 p.1 |
| Draw to the 8–9 Pair | Level-Up Shots | 1 | Academy TrickShots 11 p.1 |
| Find the Money-Ball Combination | Level-Up Shots | 1 | Academy TrickShots 20 p.2 |
| Three Rails to the 1 | Level-Up Shots | 1 | Academy TrickShots 52 p.1, Academy TrickShots 52 p.2 |

## Regression checks

Run `node --test tests/lab-curriculum.test.cjs` for curriculum invariants and `node tests/lab-curriculum.browser.cjs` with Playwright and Chromium installed for full deterministic replay and UI checks. Older browser checks written for the archived card IDs are not baseline checks for this curriculum.

The correction for original Lab #205 is rail-first contact on the 3, then the 8 from the leave. #244 is separate because it makes two balls in one stroke. #322 and #323 form one mirrored lesson with the 8, 11 and 12 present. Original cut variations now live in one cut lesson rather than separate cards.
