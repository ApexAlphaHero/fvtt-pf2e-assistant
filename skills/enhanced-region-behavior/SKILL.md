---
name: enhanced-region-behavior
description: Enhanced Region Behavior (module id "enhanced-region-behavior", v1.5.0) adds extra Scene Region behavior types to Foundry - Music, Sound Effect, Visual Effect (Sequencer), Elevation and Open Journal - plus a custom "Region Clicked" event. Its Trap and Trigger Action types are dnd5e-only and do not exist in this pf2e world. Use when a GM mentions Enhanced Region Behavior(s), region music, a region that plays a sound or animation, opens a journal or handout, sets token elevation, "Region Clicked" / click a region, or asks to add, inspect or fix such a region behavior.
---

# Enhanced Region Behavior (1.5.0, Foundry v14, pf2e)

## What it does in play

It registers new **RegionBehavior sub-types**. A GM adds them in the Region config sheet
(Behaviors tab, "+") like core behaviors. Each one reacts to the region events ticked in its
`events` list (token enters, exits, moves, turn start, and so on) and to the module's own
`regionClicked` event.

Behavior types on pf2e (the Sequencer ones need Sequencer active):

| Behavior type (exact `type` string) | UI name | What happens when it fires |
|---|---|---|
| `enhanced-region-behavior.Music` | Music | Asks the active GM client to stop current music (optional) and start songs or a whole playlist |
| `enhanced-region-behavior.SoundEffect` | Sound Effect | Plays one audio file or Sequencer database sound |
| `enhanced-region-behavior.VisualEffect` | Visual Effect | Plays an image, animation or Sequencer database effect over the region's shapes or at the token |
| `enhanced-region-behavior.Elevation` | Elevation | Stops the token's move and replays the remaining waypoints at a fixed elevation |
| `enhanced-region-behavior.Journal` | Open Journal | Shows a journal entry or page to the triggering user (optionally to everyone) |

**Not available here:** `enhanced-region-behavior.Trap` and `enhanced-region-behavior.TriggerAction`.
The source registers them only when `game.system.id === "dnd5e"` and deletes them otherwise.
They use 5e saves, skills, damage types and MidiQOL. If a GM asks for a pf2e trap that rolls a
save, say this module cannot do it on pf2e. Suggest Monk's Active Tile Triggers (see the
`monks-active-tiles` skill) or core region behaviors instead, or roll by hand with `roll-check`.
Visual Effect exists only because Sequencer is active. If Sequencer is ever disabled, the type is
removed.

The module has **no public API**, adds **no document flags**, and stores no data outside the
behaviors themselves. Everything is in the `system` data of embedded `RegionBehavior` documents.

## Data model

A behavior is an embedded document: `Scene.<sceneId>.Region.<regionId>.RegionBehavior.<id>`.
Stored source:

```json
{
  "name": "Tavern music",
  "type": "enhanced-region-behavior.Music",
  "disabled": false,
  "system": { "events": ["tokenEnter"], "...type fields...": "..." }
}
```

`system.events` is an array of event names. Each type accepts only the events below. Values
outside its list fail validation.

| Event value | Music | SoundEffect | VisualEffect | Elevation | Journal |
|---|---|---|---|---|---|
| `tokenEnter` / `tokenExit` | yes | yes | yes | yes | yes |
| `tokenAnimateIn` / `tokenAnimateOut` | yes | yes | yes | - | yes |
| `tokenMoveIn` / `tokenMoveOut` | yes | yes | yes | - | yes |
| `tokenMoveWithin` | - | yes | yes | - | - |
| `tokenTurnStart` / `tokenTurnEnd` | yes | yes | yes | - | yes |
| `tokenRoundStart` / `tokenRoundEnd` | yes | - | - | - | yes |
| `behaviorActivated` / `behaviorDeactivated` | - | - | yes | - | - |
| `regionClicked` (module event) | yes | yes | yes | - | yes |

Default `events`: empty for every type except VisualEffect, which defaults to `["behaviorDeactivated"]`.

Type fields (`system.*`) are in [behavior-fields.md](behavior-fields.md). In short:

- **Music**: `playlistName` (string), `songNames` (comma-separated string), `playAll` (bool, default false),
  `stop` (bool, default **true**), `playPlaylist` (bool, default false).
- **SoundEffect**: `soundPath` (string, required), `volume` (number 0-1, default 0.8).
- **VisualEffect**: `imagePath` (string), `duration` (number >= 0, default 0), `scale` (number >= 0.1, default 1),
  `infinite`, `belowTokens`, `playAtTokenLocation` (bools, default false).
- **Elevation**: `elevation` (number, default 0).
- **Journal**: `journalId` (JournalEntry **UUID**, e.g. `JournalEntry.abc123`), `journalName` (string),
  `journalPageId` (JournalEntryPage **UUID**, e.g. `JournalEntry.abc123.JournalEntryPage.def456`),
  `showToAll` (bool, default false).

## Settings

One world setting. Read the current value with `get-settings {"module":"enhanced-region-behavior"}`. Do not assume it.

| Key | Scope | Default | Effect |
|---|---|---|---|
| `globalOnClick` | world | false | Adds "Region Clicked" to the event choices of **every** behavior type, core ones included. The module's hint warns that some behaviors may break with it. **Requires a page reload.** |

Music, SoundEffect, VisualEffect and Journal always offer `regionClicked`, even with `globalOnClick` off.
Elevation offers it only when `globalOnClick` is on, and it would do nothing on a click anyway (it needs movement data).

## Inspect

1. Find regions on a scene (with their UUIDs):
   `list-placeables {"type":"regions","scene":"<scene name or uuid>"}`. Omit `scene` for the viewed scene.
   Behaviors are embedded documents, not flags. A `flag` filter will not find them, so read each
   region's behaviors in step 2.
2. Read a region's behaviors:
   `get-document-raw {"uuid":"Scene.X.Region.Y","path":"behaviors"}`. Then read one behavior in full with
   `get-document-raw {"uuid":"Scene.X.Region.Y.RegionBehavior.Z"}`. Look for `type` starting with
   `enhanced-region-behavior.`.
3. Check what a Journal behavior points at: `get-document {"uuid":"<system.journalId or journalPageId>"}`.
   For Music, the playlist and song names must exist. There is no playlist search tool in this list:
   use `get-document` on a playlist UUID the GM gives you, or ask the GM. Names are matched exactly (`getName`).
4. Sequencer database paths for sound and visual effects (dot paths such as `jb2a.<effect>.<variant>`)
   cannot be validated with these tools. Ask the GM to confirm the path in Sequencer's Database Viewer.
   Check `list-modules` for which effect packs (e.g. JB2A) are active before suggesting one.

## Change

All of these need GM approval. Always give a `reason`.

**Add a behavior to an existing region** (preferred. Let the GM draw the region in the UI):

```json
create-document {
  "documentName": "RegionBehavior",
  "parent": "Scene.X.Region.Y",
  "data": {
    "name": "Play tavern theme",
    "type": "enhanced-region-behavior.Music",
    "system": {
      "events": ["tokenEnter"],
      "playlistName": "Tavern",
      "songNames": "Drunken Sailor, Barley Mow",
      "playAll": false,
      "stop": true,
      "playPlaylist": false
    }
  },
  "reason": "Add Music behavior so the tavern theme starts when a token enters"
}
```

More examples (`data` objects; replace every `<...>` with a real, confirmed path or UUID):

- Sound on click: `{"name":"Bell","type":"enhanced-region-behavior.SoundEffect","system":{"events":["regionClicked"],"soundPath":"<audio file path or Sequencer sound path>","volume":0.6}}`
- Persistent effect while the behavior is enabled:
  `{"name":"Fog","type":"enhanced-region-behavior.VisualEffect","system":{"events":["behaviorActivated","behaviorDeactivated"],"imagePath":"<Sequencer database path or image/video file>","infinite":true,"belowTokens":true,"scale":1}}`
- Effect at the token on entry: `{"name":"Impact","type":"enhanced-region-behavior.VisualEffect","system":{"events":["tokenEnter"],"imagePath":"<Sequencer database path or image/video file>","playAtTokenLocation":true,"duration":0}}`
- Ledge: `{"name":"Up to balcony","type":"enhanced-region-behavior.Elevation","system":{"events":["tokenEnter"],"elevation":10}}`
- Handout page: `{"name":"Show letter","type":"enhanced-region-behavior.Journal","system":{"events":["tokenEnter"],"journalId":"JournalEntry.abc","journalPageId":"JournalEntry.abc.JournalEntryPage.def","showToAll":true}}`

Get journal and page UUIDs with `search-journals` or `read-journal`. Store full UUIDs, not bare ids.

**Edit a behavior**: `update-document {"uuid":"Scene.X.Region.Y.RegionBehavior.Z","changes":{"system.elevation":5,"system.events":["tokenEnter","tokenExit"]},"reason":"..."}`.
`system.events` is replaced as a whole array. Send the full list.

**Turn off without deleting**: `update-document` with `{"disabled": true}`. For a VisualEffect with
`behaviorDeactivated` ticked, this also ends its running effect.

**Remove**: `delete-document {"uuid":"Scene.X.Region.Y.RegionBehavior.Z","reason":"..."}`. The module
only ends a running effect inside its own event handler, so for an `infinite` visual effect that is still
playing, disable it first (step above, with `behaviorDeactivated` ticked) and then delete.

**Setting**: `set-setting {"module":"enhanced-region-behavior","key":"globalOnClick","value":true,"reason":"..."}`,
then tell the GM every client must reload.

Creating a whole Region (shapes, levels) through `create-document` is possible, but region shape
data is fiddly in v14. Prefer to have the GM draw the region with the Region tool and then add behaviors.

## Module commands

None. The module exposes no API. Its only cross-client hooks are internal `CONFIG.queries`
handlers (`handleMusicRegion`, `updateTargets`, `itemUse`). Do not call them.

## Pitfalls

- **Who runs it**: every type runs only on the client of the user whose action caused the event
  (`event.user.isSelf`). If that client lacks a needed module, permission or the file, nothing happens.
- **Music needs a GM online**: the trigger is forwarded to `game.users.activeGM`. With no GM connected
  it does nothing. `stop` defaults to **true**, so all current music stops first. `playPlaylist` works only
  when `playlistName` matches a playlist. With no `playlistName`, songs are searched in every playlist,
  and every match is collected. Song and playlist names must match exactly.
- **Sound Effect**: with Sequencer active (it is), it plays through Sequencer, which also accepts
  Sequencer database paths. The non-Sequencer fallback only emits the core `playAudio` socket.
  Empty `soundPath` shows a "No sound path specified" warning.
- **Visual Effect duration units**: the field hint says seconds, but the value goes straight to Sequencer's
  `.duration()`, which uses **milliseconds**. The README also says ms. Use ms (e.g. 3000). The module's
  hint and README say 0 plays the full effect. `infinite` ignores `duration` and persists the effect. `scale` with `playAtTokenLocation` scales relative to the token. Without it,
  the effect is masked to each non-hole region shape and tied to the region. Each new trigger first
  ends the previous effect of the same behavior (named `VisualEffectRegion-<behaviorId>`).
- **Elevation** works only on `tokenEnter`/`tokenExit` during actual movement (it needs movement
  data). If the event carries no token or no movement data, it does nothing. It stops the move, waits for
  the animation, then re-issues the remaining non-intermediate waypoints at the fixed elevation.
- **Journal**: `journalId`/`journalPageId` take priority over `journalName`. Old bare ids are migrated
  to UUIDs. If you see the "Migration failed for journalPageId" warning, rewrite `journalPageId` as a full
  page UUID. The triggering user's client emits the core `showEntry` socket directly with `force: true`
  (to that user, plus to everyone if `showToAll`). Whether the content appears for a player-triggered
  show without ownership is not verified in the source. If players see nothing, give them Observer
  ownership of the entry, or test it with the GM triggering.
- **regionClicked** fires on a left-click with the **Token layer** active. It runs for every region under
  the cursor. The "token" passed is the user's first controlled token, or else their first owned token, or
  null. A VisualEffect with `playAtTokenLocation` does nothing without a token. The click hook is
  registered through libWrapper (a bundled shim is used if lib-wrapper is not active).
- **Music `stop`** runs before the song lookup, so with `stop` true current music stops even when no
  song matches.
- Trap/Trigger Action docs in the README (DC, Save Ability, MidiQOL) are 5e-only. Never offer them on pf2e.
- The behavior config sheet is core Foundry's. There is no separate module UI.

Source: https://github.com/txm3278/Enhanced-Region-Behaviors at tag `1.5.0` (commit 965f440),
read from `module.json`, `scripts/module.ts`, `scripts/settings.ts`, `scripts/events.ts`,
`scripts/regionBehaviors/*.ts`, `languages/en.json`, `README.md`.
