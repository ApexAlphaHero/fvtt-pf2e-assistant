---
name: monks-pf2e-encounter-aftermath
description: Monk's PF2e Encounter Aftermath (monks-pf2e-encounter-aftermath) adds an "Aftermath" tab to the pf2e Party sheet where each party member queues post-combat activities (macros, actions, feats, spells, items, "Do Nothing") with a duration in minutes; the GM clicks Advance to move game time to the next finished activity, then players Run them. Use when the GM mentions Encounter Aftermath, the Aftermath tab, post-combat activities, "what is everyone doing after the fight", Do Nothing, Advance, Run and Repeat, time spent/remaining, previous activities, or the "Combat is over!" chat card.
---

# Monk's PF2e Encounter Aftermath

Module id and flag namespace: `monks-pf2e-encounter-aftermath`. Version read: 14.01.

## What it does in play

- Adds an **Aftermath** tab (after Exploration) to the pf2e **Party sheet**. All logic uses the active party (`game.actors.party`). Only members of type `character` get an activity row.
- A member's owner (or the GM) drags a Macro, Item (action, feat, spell, other item) or Action onto that member's row in the Aftermath tab. It becomes an activity with a duration of 10 minutes (more if the same action is already queued and `auto-increase-interval` is on). Owners can change the duration with a dropdown: Instant (0), 5, 10, 20, 30, 40, 50, 60, 120 minutes.
- Right-click the empty slot of a member with no activities -> **Do Nothing**: a 10-minute placeholder with no Run button.
- **Advance** (shown to users who can edit the party sheet, normally the GM): the module finds the smallest remaining time over all members' activities, adds it to every activity's `elapsed`, adds it to the party's `timeSpent`, and advances world time by that many minutes. Finished Do Nothing entries are removed and recorded in Previous. If any activity is already finished (remaining <= 0, including Instant ones) Advance refuses with "Party has activities that can be performed"; those must be run or cleared first. With no activities it says "Party has no activities to perform".
- When an activity's time is up, its owner clicks **Run** (or **Run and Repeat**, which then queues the same action again with a fresh 10-minute interval, stacked if `auto-increase-interval` is on). Run is disabled while time remains. Running does:
  - Macro: controls the actor's token on the canvas (if one is there), then executes the macro on the clicking user's client.
  - Spell item: casts it through `item.spellcasting.cast(...)`. This needs the spell item on the actor; a spell that has no spellcasting entry (e.g. a compendium spell) throws and the activity is not cleared.
  - Action or feat item: only if it has a pf2e `selfEffect`, that effect item is created on the actor. Otherwise nothing mechanical happens.
  - Any other item: nothing mechanical.
  - Then the activity is removed from `activities`. If its `actionUuid` still resolves, it is pushed to the member's Previous list (max 5, newest first).
- Previous activities are shown as icons only on a member's empty slot (no queued activities). Clicking one queues that action again with interval 10 (0 if the stored interval was under 10), not the stored interval.
- Summary box: Time spent (party `timeSpent`, minutes), Time remaining (largest remaining over all activities), and "Aftermath activities" (count of all queued activities that have a Run button, finished or not). "Clear" links: in the summary, clear stats only (`timeSpent` = 0); in the content header, clear all (`timeSpent` = 0 and every member's `activities` = []); on each activity, clear that one.
- On combat delete (only if the combat had started): optional clearing of all activities and stats, an optional "Combat is over!" chat card showing combat length (rounds x 6 s) with a GM-only clock button and an "Open party sheet" button, and optionally opens the party sheet on the Aftermath tab.

It has no compendium content, no tile/scene data, and no public API.

## Data model

All data are actor flags under `flags.monks-pf2e-encounter-aftermath`:

| Document | Key | Type | Meaning |
|---|---|---|---|
| Party actor (`type: "party"`) | `timeSpent` | number (minutes) | Total time advanced via Advance since last clear |
| Member character actor | `activities` | array of Activity | Queued activities |
| Member character actor | `previous` | array of Previous (max 5, newest first) | Recently completed activities |

Activity object:
```
{ "uuid": "<16-char foundry randomID, identifies this entry>",
  "actionUuid": "<UUID of Macro/Item>" | "nothing",
  "name": "Treat Wounds", "img": "path.webp",   // may be missing (see below)
  "interval": 10,      // total minutes needed (number)
  "elapsed": 0,        // minutes already advanced (number)
  "showRun": true }    // false only for Do Nothing (auto-removed when done)
```
`remaining = interval - elapsed`; runnable when `remaining <= 0`. Drag-and-drop stores no `name`/`img` (they are `undefined`); the sheet fills them from `actionUuid` on render without saving. Entries whose name is still empty after that (unresolvable `actionUuid` and no stored name) are hidden in the tab but still count for Advance and Time remaining. Do Nothing entries store `name: "Do Nothing"`, `img: "icons/svg/sleep.svg"`.

Previous object: `{ "uuid": "<actionUuid or 'nothing'>", "interval": n, "name": "...", "img": "...", "showRun": bool }`. When `track-previous` is on, rendering prunes entries whose UUID no longer resolves.

Chat cards: the combat-end card has `flags.monks_pf2e_encounter_aftermath = { assigned: false, timeSpent: <seconds> }` (underscores); whisper cards have `flags.monks_pf2e_encounter_aftermath = { whisper: true }`. Module bug: the clock button then writes `assigned: true` under `flags.monks-pf2e-encounter-aftermath` (hyphens), so the underscore `assigned` never becomes true; the button is only stopped by being removed from the message content.

## Settings

Read current values with `mcp__foundry__get-settings {"module":"monks-pf2e-encounter-aftermath"}`; never assume. Details: [settings.md](settings.md).

| Key | Scope | Default | Effect |
|---|---|---|---|
| `show-after-combat` | world | true | Post "Combat is over!" card on combat end |
| `clear-after-combat` | world | true | On combat end, timeSpent = 0 and all members' activities = [] |
| `chat-summary` | world | false | After Advance, post a chat card listing finished activities per member |
| `open-after-combat` | client | true | Open party sheet on Aftermath tab on combat end |
| `notification-on-advance` | client | true | Show the "Party has spent N minutes" toast on other clients |
| `track-previous` | client | true | Show/prune the Previous activities list |
| `auto-increase-interval` | client | true | Adding an action already queued stacks its duration (+10 over the longest remaining of that action) |
| `resolve-whisper` | client | false | After Advance, other clients whose user's assigned character is in the party whisper themselves a card with Run buttons for that character's finished activities |

Client-scope settings live in each browser. `get-settings`/`set-setting` only see/change the client the assistant is connected through; each player sets their own in Configure Settings.

## Inspecting with the tools

1. Confirm the module is active: `mcp__foundry__list-modules {"activeOnly": true}`.
2. Find the party: `mcp__foundry__find-actors {"type": "party"}`. If several, the module uses only the active party; ask the GM which one is active if unclear.
3. Party stats: `mcp__foundry__get-document-raw {"uuid": "Actor.<partyId>", "path": "flags.monks-pf2e-encounter-aftermath"}` -> e.g. `{ "timeSpent": 30 }`.
4. Members: try `mcp__foundry__get-document-raw {"uuid": "Actor.<partyId>", "path": "system.details.members"}` (expected: array of `{uuid}`; this pf2e path is not from the module's source). If it returns nothing, use `mcp__foundry__get-document {"uuid": "Actor.<partyId>"}` and read the members from it.
5. Each member's queue: `mcp__foundry__get-document-raw {"uuid": "Actor.<memberId>", "path": "flags.monks-pf2e-encounter-aftermath"}` -> `{ activities: [...], previous: [...] }`.
6. Resolve what an activity does: `mcp__foundry__get-document {"uuid": "<actionUuid>"}`.

Compute for the GM: per activity `remaining = interval - elapsed`; next Advance amount = min remaining over all activities of all members; Time remaining = max remaining. If any remaining <= 0, Advance will refuse until those are run or cleared.

## Changing it with the tools

Always read the current array first and write the whole array back (flags are arrays; dot-paths cannot patch one element). All writes show the GM an approval dialog.

Queue an activity (replicates drag-and-drop; generate a fresh 16-character alphanumeric `uuid`; `name`/`img` are optional but help the chat summary and whisper card, which use the stored name):
```
mcp__foundry__update-document {
  "uuid": "Actor.<memberId>",
  "changes": { "flags.monks-pf2e-encounter-aftermath.activities": [
    ...existing entries...,
    { "uuid": "a1B2c3D4e5F6g7H8", "actionUuid": "Compendium.pf2e.actionspf2e.Item.<id>",
      "name": "Treat Wounds", "img": "<item img>", "interval": 10, "elapsed": 0, "showRun": true } ] },
  "reason": "Queue Treat Wounds (10 min) for Valeros in Encounter Aftermath"
}
```
Use `search-compendium` to find the action/feat UUID. For a spell, use the spell item on the actor (`Actor.<id>.Item.<id>`, from `get-actor` with `includeItems`), because Run casts through the item's spellcasting entry. Use intervals from the dropdown list (0, 5, 10, 20, 30, 40, 50, 60, 120) so the dropdown shows the value.

Do Nothing entry (only add it to a member with no other activities, as the UI does): `{ "uuid": "<random>", "actionUuid": "nothing", "name": "Do Nothing", "img": "icons/svg/sleep.svg", "interval": 10, "elapsed": 0, "showRun": false }`.

Change duration: rewrite the array with that entry's `interval` changed.

Clear one activity: rewrite the array without it. Clear a member: `{"flags.monks-pf2e-encounter-aftermath.activities": []}`.

Clear stats: on the party actor `{"flags.monks-pf2e-encounter-aftermath.timeSpent": 0}`. "Clear all" in the UI = that plus every member's `activities: []`.

Remove a previous entry: rewrite `previous` without it (the UI's right-click Remove does not work, see Pitfalls).

Settings (world-scope ones are the meaningful targets):
```
mcp__foundry__set-setting { "module": "monks-pf2e-encounter-aftermath", "key": "chat-summary", "value": true,
  "reason": "Post a summary of finished aftermath activities after each Advance" }
```

## What only the module UI can do

- **Advance**: also advances world time; the assistant has no world-time tool. Tell the GM to click Advance on the Aftermath tab. Do not fake it by editing `elapsed`/`timeSpent` (the game clock would then be wrong). You may report how far the next Advance will go.
- **Run / Run and Repeat**: executes the macro, casts the spell, or applies the self-effect, and maintains `previous`. Tell the owning player or GM to click Run. If asked to just apply a feat's self-effect, you may use `add-from-compendium` with the effect's compendium UUID and then remove the activity from the array yourself, but say that is a manual substitute.
- The combat-end clock button and whisper Run buttons are chat-card UI.

## Pitfalls

- Uses `game.actors.party` only (the active party). Non-character members (familiars, NPCs) have no row.
- UI writes need OWNER of the member actor; the assistant's update-document runs as GM.
- v14 / pf2e 8.x: the tab is injected by wrapping `foundry.appv1.sheets.ActorSheet.prototype._renderInner` and checking `constructor.name == "PartySheetPF2e"`; tab buttons are wired in the `renderPartySheetPF2e` hook, chat-card buttons in the `renderChatMessage` hook with jQuery `html.find`. If the GM reports a missing Aftermath tab or dead chat-card buttons, treat it as a module/version compatibility issue, not bad data; flags can still be inspected and edited with the tools above.
- The combat-end clock button reads `message.data.flags`, an old (pre-v10) accessor. If the GM says the clock button does nothing, that is the likely cause; the GM has to advance world time another way (the assistant cannot).
- Module bug: right-click Previous activity -> Remove filters by `li.dataset.uuid`, but the element only has `data-activity-uuid`, so nothing is removed. Remove entries with update-document instead.
- Changes made via update-document show on the open party sheet only after it re-renders (actor updates usually trigger it; otherwise close and reopen the sheet).
- With `auto-increase-interval`, adding the same action twice gives the second one a longer interval (stacked), by design.
- Combat-end length is `round * 6` seconds, not real turn time.
- `clear-after-combat` (default on) wipes queued activities and `timeSpent` (not `previous`) when any started combat is deleted.

Source: https://github.com/ironmonk108/monks-pf2e-encounter-aftermath at tag 14.01 (commit d0979fbb9319a9fac40993293279d05a472cff9c).
