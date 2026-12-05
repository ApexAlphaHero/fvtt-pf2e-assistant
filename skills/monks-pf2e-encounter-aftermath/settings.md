# Encounter Aftermath settings (v14.01)

Namespace `monks-pf2e-encounter-aftermath`. All are Boolean and shown in Configure Settings. Confirm values with `mcp__foundry__get-settings {"module":"monks-pf2e-encounter-aftermath"}`.

| Key | Scope | Default | UI name | What the code does |
|---|---|---|---|---|
| `show-after-combat` | world | true | Show After Combat | On `deleteCombat` of a started combat, the primary active GM posts a "Combat is over!" card (speaker: party) with "Combat took: Xm YYs" (round x 6 s), a GM-only clock button meant to call `game.time.advance(seconds)` (its handler reads `message.data.flags`, an old accessor, so it may fail in v14), and an "Open party sheet" button. |
| `clear-after-combat` | world | true | Clear After Combat | Same trigger: sets party `timeSpent` to 0 and every member's `activities` to `[]`. `previous` is kept. |
| `open-after-combat` | client | true | Open After Combat | Same trigger, on every client with it on: opens the party sheet on the Aftermath tab. |
| `notification-on-advance` | client | true | Notification on Advance | Other clients show the "Party has spent N minutes on activities" toast after Advance (the GM who clicked always sees it). |
| `track-previous` | client | true | Track Previous Activities | Renders the Previous activities icons (up to 5) on empty member slots and prunes entries whose UUID no longer resolves. `previous` is written on Run regardless of this setting. |
| `auto-increase-interval` | client | true | Auto Increase Interval | On add, new interval = (longest remaining of the same actionUuid already queued) + 10 (or + 0 when re-adding from Previous with interval < 10). Off: always 10 (or 0). |
| `chat-summary` | world | false | Chat Summary | After Advance, the user who clicked Advance posts a non-whispered card (speaker: party, flavor "The following players have actions to resolve") listing each member's finished activities by stored name. Nothing is posted if none are finished. |
| `resolve-whisper` | client | false | Show Resolve Chat Message | After Advance, every other connected client (not the one that clicked Advance) with this on, whose user's assigned character is in the party, whispers itself a card with Run buttons for that character's finished activities. |
