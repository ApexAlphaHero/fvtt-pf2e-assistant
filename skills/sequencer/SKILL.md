---
name: sequencer
description: Sequencer (sequencer) is a Foundry VTT library/module that plays animated effects (webm/images), sounds and token motions on the canvas, usually driven by macros or other modules (JB2A, PF2e Graphics, Automated Animations), with an Effect Player, Sequencer Manager and Database Viewer. Use when a GM mentions Sequencer, a stuck or persistent effect/animation/aura on a token or the map, the Sequencer layer or Effect Player, the Sequencer Database (jb2a.* paths), Sequencer permissions, or wants to play, list or end a visual effect.
---

# Sequencer (sequencer) 4.3.2, Foundry v14, pf2e 8.7.1

Sequencer is an effects engine. It has no actor, item or chat-card features of its own;
macros and other modules call its JavaScript API (`new Sequence()...play()`,
`Sequencer.EffectManager`, ...). You cannot run that JavaScript. You can read its
settings, read the hidden journal where it stores persistent effects, and (if the
reviewer installed them) use the module commands listed below.

## What it does in play

- **Effects**: animated or static images drawn on the canvas, at a point, on/attached
  to a placeable (token, tile, template, drawing, region), or stretched between two.
  Non-persistent effects play once and vanish. **Persistent** effects (`.persist()`)
  stay until ended and come back after reload/scene change.
- **Sounds**: positional or global sounds, optionally persistent.
- **Motions** (`.motion()`): visual-only movement/scale/tint/fade of a placeable's
  sprite (e.g. a "flying" bob). The document position does not change.
- **Sequencer Database**: asset modules (JB2A, Jack Kerouac's, etc.) register
  dot-paths such as `jb2a.fire_bolt.orange` that resolve to files. Effects with no
  asset module installed have nothing to play.
- **UI** (scene controls, "Sequencer Layer" group, icon list-ol; the Manager and
  Database Viewer buttons are also added to Token controls unless the client setting
  `showTokenSidebarTools` is off):
  - *Select Effect* tool: click effects on the canvas to select/move/delete them
    (Delete key ends the selected effect).
  - *Effect Player* (play icon): pick a file or database path, click/drag on the
    canvas to play it; has its own player presets (client setting `effectPresets`).
  - *Sequencer Manager* (film icon): a tab of the same window as the Player (tabs
    Player, Manager, Sequences, How To). Lists running effects, sounds and motions
    with "end all" buttons. It lists only effects the user may end and skips effects
    marked `private`.
  - *Database Viewer* (database icon): browse/search registered database paths and
    preview them.
- A user may end an effect if they are a GM, created it, can update the document it
  is attached to, or their role is above the `permissions-effect-delete` threshold.
  Only effects on the scene the client is **viewing** are loaded and can be listed
  or ended.

## Data model

Since Sequencer 4.0.0, persistent data is **not** on tokens/actors/scenes. A GM-side
migration moved it into one hidden JournalEntry:

- Name: `sequencerDatabase` (created on GM login; `ownership.default` = OWNER).
  Sequencer hides it from the Journal sidebar and blocks deleting it.
- `flags.sequencer.effects.<key>`: array of `[effectId, effectData]` pairs.
- `flags.sequencer.sounds.<key>`: same shape, persistent sounds.
- `flags.sequencer.motions.<key>`: same shape, persistent motions.
- `<key>` is the owning document's UUID with every `.` replaced by `-`:
  - Effect attached to a token (`attachTo`): `Scene-<sceneId>-Token-<tokenId>`.
  - Effect placed at a location / not attached: the scene, `Scene-<sceneId>`.
  - `.persist(true, {persistTokenPrototype: true})` attached to a **linked** actor's
    token: stored on `Actor-<actorId>` and replayed on every active token of that actor.
- Entries whose document no longer exists are pruned automatically when a client
  loads the scene.
- Writes go through Sequencer's own socket to the designated user (the active GM
  when one is online), debounced 250 ms. Nothing re-reads the journal when it changes: editing it does not start or
  stop anything already on screen.

Key effectData fields (full list: [effect-data.md](effect-data.md)): `_id`,
`flagVersion` ("3.2.1"), `sceneId`, `creatorUserId`, `moduleName`, `name`, `origin`,
`file` (database path or file path), `source`/`target` (UUID string or `{x,y}`),
`attachTo` (`{active, align, ...}` or false), `persist`, `persistOptions`,
`tiedDocuments` (UUIDs; effect ends when any is deleted), `users` (array of user ids
or false = everyone), `private`, `temporary`.

Sequencer also reads (never writes) scene flags of isometric modules (Grape Juice
Isometrics `is_isometric`, Isometric Perspective `isometricEnabled`) to offset effects.

## Settings

Always read current values: `get-settings {"module":"sequencer"}`. Client-scope
values returned are those of the GM browser the bridge runs in.

World (affect everyone; all require reload). Value is a role threshold: 0 = Players
and above, 1 = Trusted and above, 2 = Assistant GM and above, 3 = Only GMs.
| key | default | controls |
|---|---|---|
| `permissions-effect-create` | 0 | who may play effects (macros and Effect Player) |
| `permissions-effect-delete` | 2 | who may end **anyone's** effects in the Manager |
| `permissions-sound-create` | 0 | registered, but nothing in 4.3.2 checks it: changing it does not restrict sounds |
| `permissions-preload` | 1 | who may preload files for other clients |
| `permissions-sidebar-tools` | 0 | who sees the Sequencer layer tools (Select/Player/Manager also need effect-create; Database Viewer needs only this) |

Client (per browser; most require reload): `effectsEnabled` (true; false = this
client renders no effects), `soundsEnabled` (true), `showSidebarTools` (true),
`showTokenSidebarTools` (true), `user-effect-opacity` (0-100, default 50: how visible
effects meant for other users are to you), `enable-above-ui-screenspace` (true),
`enable-fix-pixi` / `enable-global-fix-pixi` (false; alpha fixes), `debug` (false).
Hidden: `effectPresets` (Effect Player presets, client), `db-list-view` (client),
`update-notice-shown-version` (world). Do not edit hidden settings.

## Inspect

1. Is it installed/active, and which asset packs exist:
   `list-modules {"activeOnly": true}` (look for `sequencer`, `JB2A_DnD5e`,
   `jb2a_patreon`, `pf2e-graphics`, `autoanimations`, `animated-spell-effects*`).
2. Settings: `get-settings {"module":"sequencer"}`.
3. Persistent effects stored in the world: find the journal with
   `search-journals {"query": "sequencerDatabase"}`. If it returns a UUID:
   `get-document-raw {"uuid": "JournalEntry.<id>", "path": "flags.sequencer.effects"}`
   (large results come back as an outline; then drill in with
   `"path": "flags.sequencer.effects.Scene-<sceneId>-Token-<tokenId>"`).
   If the search finds nothing, say so; the journal may not exist yet (no GM has
   logged in since install) or the search tool may skip hidden entries.
4. Map keys to things: `Scene-AbC-Token-XyZ` is `Scene.AbC.Token.XyZ`; use
   `get-document {"uuid": "Scene.AbC.Token.XyZ"}` or `list-placeables {"type":
   "tokens", "scene": "AbC"}`. Do not look for effects in a `sequencer` flag
   namespace on tokens/actors: the 4.0.0 migration moved them into the journal.
5. Live (currently rendered) effects, including non-persistent ones, are only
   visible through the `list-effects` module command or the Sequencer Manager UI.

## Change

- **Play / end effects**: use the module commands below if installed; otherwise tell
  the GM to use the Effect Player / Sequencer Manager (or Select tool + Delete).
  There is no document you can create that makes an effect appear.
- **Permissions**, e.g. let only Trusted players play effects:
  `set-setting {"module":"sequencer","key":"permissions-effect-create","value":1,
  "reason":"Restrict Sequencer effects to Trusted players"}`. Then tell the GM every
  client must reload (F5).
- **Client toggles** (`effectsEnabled`, `soundsEnabled`, `user-effect-opacity`, ...)
  only change the GM browser running the bridge; each player sets their own in
  Configure Settings > Sequencer.
- **Remove an orphaned/stuck persistent effect from storage** (last resort, after the
  Manager or `end-effects` failed): read the key first, then
  `update-document {"uuid": "JournalEntry.<id>", "changes":
  {"flags.sequencer.effects.-=Scene-AbC-Token-XyZ": null}, "reason": "Remove stuck
  Sequencer effects stored for token XyZ"}`. This deletes **all** effects stored for
  that key. It does not remove what is on screen now; the GM must reload the scene
  (or F5) and players too. Never rewrite individual entries inside the arrays by hand;
  never delete the whole `flags.sequencer` object or the journal.

## Module commands (only if the reviewer added them)

Check with `list-module-commands {"module":"sequencer"}`. Proposed:
- `list-effects {name?, objectUuid?}`: running effects on the GM's viewed scene.
- `end-effects {effectIds?, name?, objectUuid?}` [approval]: end matching effects
  (also removes their stored persistence). `{"all": true}` ends every effect on the
  viewed scene.
- `play-effect {file, sourceUuid, targetUuid?, attach?, persist?, name?, scale?,
  scaleToObject?, belowTokens?, duration?}` [approval]: play a database path or file on
  a token/tile on the viewed scene, optionally stretched to a target.
- `search-database {query}`: registered database paths matching text, e.g.
  `"jb2a.healing"` or `"fire bolt"`.
- `end-motions {objectUuid?, name?, settle?}` [approval]; `{"all": true}` ends every
  motion on the viewed scene.
All of them act only on the scene the GM's browser is viewing; if the token is on
another scene, ask the GM to view it first.

## Pitfalls

- Effects are client-side visuals; there is no Effect document. "Remove the glow on
  this token" is a Sequencer Manager / `end-effects` job, not `update-document` on the
  token. Check pf2e conditions/effects (`get-actor`) first: many auras are drawn by
  other modules (PF2e Graphics, Automated Animations) reacting to an item or effect on
  the actor, and will be replayed if that item/effect stays.
- Effects created by modules with `.persist()` and `tieToDocuments` end when the tied
  ActiveEffect/item is deleted; removing that pf2e effect is the clean fix.
- Players whose role is not above `permissions-effect-create` get nothing when a
  Sequence plays (no warning on that path); macros "doing nothing" for players is
  often this setting.
- Effects for specific users (`users` field) are not played for other players. GMs
  outside the list still see them, faded and greyed at their `user-effect-opacity`.
- Core setting Photosensitive Mode on a client stops all Sequencer visuals there.
- `effectsEnabled` false on a client hides every effect for that person only.
- Effects play only for clients viewing that scene; a player on another scene sees it
  when they switch only if it is persistent.
- v14: Sequencer itself deletes journal keys with `ForcedDeletion`. Whether
  update-document's `-=key: null` form works on v14 is unconfirmed: after the
  update, re-read the key with get-document-raw; if it is still there, stop and send
  the GM to the Sequencer Manager.
- Database paths need the asset module active; a missing path shows an error
  notification ("Could not find <path> in database") and nothing plays.

Source: https://github.com/fantasycalendar/FoundryVTT-Sequencer at tag 4.3.2 (commit dc0f3dc).
