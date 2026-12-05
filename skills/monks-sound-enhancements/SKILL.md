---
name: monks-sound-enhancements
description: Monk's Sound Enhancements (monks-sound-enhancements) adds per-actor and per-item sound effects (Token HUD speaker button, optional auto-play on combat turn), hidden playlists and hidden sound names, a Sounds tab in the Playlist sheet, and @Sound[...] journal links. Use when the GM asks about actor/monster/item sound effects, roars on a token, combat turn sounds, hiding a playlist or track name from players, Actor Sound / Item Sound dialog, or the MATT "Play Actor Sound" action.
---

# Monk's Sound Enhancements (monks-sound-enhancements)

## What it does in play

- **Actor sound effects.** An actor can store an audio file (or wildcard) plus a volume. A speaker button on the Token HUD plays it on every client; clicking it again stops it. Only GM clients list playing effects, in a "Sound Effect" section near the top of the Playlists sidebar (below the volume controls), with a per-effect volume slider and stop button.
- **Combat sound.** With `playsound-combat` on, when the turn changes the GM client stops the previous combatant's token sound and calls the toggling `playSound()` on the new combatant's token (if that token's sound is still playing on the GM client, it is stopped instead). This ignores the `actor-sounds` filter: any combatant whose actor has a `sound-effect` flag plays, PCs included. It needs a GM (or, if none, an Assistant GM) logged in.
- **Item sound effects.** Items can store a sound the same way. It is played from a button in the actor sheet's inventory list (see pitfalls for pf2e).
- **Hidden playlists.** A playlist flagged hidden is not listed in the Playlists sidebar for users without Owner permission on it (Observer is not enough). If `playlist-hide-names` is true, its tracks also show as `-` instead of their name to non-owners.
- **Hidden sound names.** A single PlaylistSound flagged hide-name shows as `-` to non-owners in the playlist list. Owners see an eye-slash icon. The module applies this only to the playlist entries; it does not change the "Currently Playing" section's data, so check there before promising a name stays hidden.
- **Playlist sheet replacement.** The core Playlist config is unregistered and replaced by the module's sheet (sheet id `monks-sound-enhancement`) with two tabs: Playlist (core fields + "Hide Playlist" checkbox + description) and Sounds (list with duration, a local-only preview play button, add/delete, checkboxes). For a compendium playlist, the checkboxes + import button import only the ticked tracks. Dragging a track from this list onto another playlist's Sounds tab (in the module's sheet) copies it; holding Shift moves it.
- **Sidebar tweaks.** The playlist mode button opens a dropdown to pick the mode. Clicking a track name plays/pauses it (GM). Optional playlist description tooltip (GM only). Shift-dropping a sound onto another sidebar playlist moves it instead of copying.
- **Global "Sound Effect" volume slider** in the Playlists sidebar controls. Stored as the **client** setting `core.globalSoundEffectVolume` (default 0.5). It scales actor/item effects and journal sound links on that browser only.
- **Journal sound links.** Text `@Sound[path/to/file.ogg]{Label}` in a journal page renders a speaker link (label defaults to the path). Clicking plays the file locally for the clicker only (not broadcast). Add ` allowpause` after the path (`@Sound[path.ogg allowpause]{Label}`) so a second click pauses instead of rewinding. The path cannot contain spaces (the text inside `[]` is split on spaces). See pitfalls: the click handler may not attach on v14.
- **Hotbar.** Dragging a Playlist or PlaylistSound to the hotbar creates a script macro "Play <name>" that toggles playback.
- **PlaylistSound config drop.** Dropping a sound onto an open sound config form copies name, path, description, volume, fade, repeat and hide-name into the form (not saved until submitted).
- **Monk's Active Tiles action.** If MATT is active, the module registers the tile action group `monks-sound-enhancements` with action `actor-sound` ("Play Actor Sound"). See below.

## Data model

All flags live under the namespace `flags.monks-sound-enhancements`.

| Document | key | type | meaning |
|---|---|---|---|
| Actor | `sound-effect` | string file path | Audio file. May contain `*` wildcard; a random match is played each time. The module's dialog stores it with a leading `/` (e.g. `/sounds/dragon-roar.ogg`, `/worlds/<world>/audio/goblin-*.ogg`) unless it starts with `http`. |
| Actor | `volume` | number 0–1 | Effect volume (multiplied by each client's `globalSoundEffectVolume`). Missing **or 0** is treated as 1. |
| Item | `sound-effect`, `volume` | same as Actor | Item sound. |
| Playlist | `hide-playlist` | boolean | Hide playlist from non-owners. |
| PlaylistSound | `hide-name` | boolean | Show `-` instead of the track name to non-owners. |

- Legacy: if `sound-effect`/`volume` are missing, the module falls back to `flags.monks-little-details.sound-effect`/`volume` and copies them into its own namespace: `sound-effect` when the Token HUD button renders, both keys when the sound plays.
- Token sounds come from `token.actor`. For a **linked** token that is the world Actor. For an **unlinked** token it is the synthetic actor: base Actor flags apply to every unlinked token of that actor, unless the token's `delta` overrides them (which the dialog does when the GM opens the sheet from an unlinked token).
- Nothing is stored on tokens, scenes or combats. Currently playing effects are in memory only.

## Settings

Read current values with `get-settings {"module":"monks-sound-enhancements"}`; do not assume them.

| key | values (default) | effect | reload |
|---|---|---|---|
| `actor-sounds` | `"none"`, `"npc"` (default), `"everyone"` | Which actors get the sheet header button and Token HUD button. `npc`: sheet button on pf2e `npc` sheets; HUD button for any actor that is not `character` and has a sound. `everyone`: also `character`. `none`: no buttons. | yes |
| `item-sounds` | `"none"`, `"everyone"` (default) | Item sheet header button and inventory play buttons | yes |
| `playsound-combat` | bool (false) | Auto-play the active combatant's token sound on turn change | no |
| `playlist-hide-names` | bool (true) | Tracks of a hidden playlist are also name-hidden | no |
| `playlist-show-description` | bool (false) | Playlist description as tooltip in the sidebar (GM) | no |
| `playsound-duration` | bool (true) | Playlist sheet's Sounds tab loads each file's metadata to show durations | no |
| `change-style` | bool (true) | Extra sidebar styling for playing tracks | no |

`core.globalSoundEffectVolume` is client scope and registered under `core`, so it is not listed by get-settings for this module and cannot usefully be set for the GM or players from here. Tell the user to use the "Sound Effect" slider in the Playlists sidebar.

## Inspect

- Active and version: `list-modules {"activeOnly": true}` and look for `monks-sound-enhancements`.
- Settings: `get-settings {"module":"monks-sound-enhancements"}`.
- An actor's sound: `get-document-raw {"uuid":"Actor.<id>","path":"flags.monks-sound-enhancements"}`. Also check `flags.monks-little-details` for a legacy value.
- A selected token's sound: `get-selection`. For a linked token read the Actor as above. For an unlinked token, also read `get-document-raw {"uuid":"Scene.<sid>.Token.<tid>","path":"delta.flags.monks-sound-enhancements"}`; a value there overrides the base actor.
- An item's sound: `get-document-raw {"uuid":"Actor.<aid>.Item.<iid>","path":"flags.monks-sound-enhancements"}` (get item ids from `get-actor {"actor":"<name>","includeItems":true}`).
- Find candidate actors: `find-actors {"query":"dragon","type":"npc"}`, then read each actor's flags. There is no search by flag for actors.
- Playlist / track hidden state: `get-document-raw {"uuid":"Playlist.<id>","path":"flags.monks-sound-enhancements"}` and `get-document-raw {"uuid":"Playlist.<pid>.PlaylistSound.<sid>","path":"flags.monks-sound-enhancements"}`. To find track ids: `get-document-raw {"uuid":"Playlist.<id>","path":"sounds"}` (large playlists come back as an outline; then read single sounds).
- Valid file path: you cannot browse files with these tools. Use a path the GM gives you, or one already used elsewhere (e.g. a PlaylistSound's `path`).

## Change

All writes need GM approval; always give a clear reason.

- Give an actor a sound effect:
  `update-document {"uuid":"Actor.<id>","changes":{"flags.monks-sound-enhancements.sound-effect":"/sounds/creatures/dragon-roar.ogg","flags.monks-sound-enhancements.volume":0.8},"reason":"Dragon roar on Token HUD"}`
  Wildcard for a random pick: `"/worlds/<world>/audio/goblin/*.ogg"`.
- Only one unlinked token: write `delta.flags.monks-sound-enhancements.sound-effect` (and `.volume`) on `Scene.<sid>.Token.<tid>` instead.
- Remove an actor's sound: `update-document {"uuid":"Actor.<id>","changes":{"flags.-=monks-sound-enhancements":null},"reason":"..."}`. If legacy keys exist, also send `"flags.monks-little-details.-=sound-effect":null` and `"flags.monks-little-details.-=volume":null`, otherwise the legacy value is copied back. Never delete the whole `monks-little-details` namespace (that module stores other data there).
- Item sound: same keys on `Actor.<aid>.Item.<iid>` (or a world `Item.<id>`).
- Hide / reveal a playlist: `update-document {"uuid":"Playlist.<id>","changes":{"flags.monks-sound-enhancements.hide-playlist":true},"reason":"Hide boss music from players"}`. `false` reveals.
- Hide / reveal one track name: `update-document {"uuid":"Playlist.<pid>.PlaylistSound.<sid>","changes":{"flags.monks-sound-enhancements.hide-name":true},"reason":"..."}`.
- Journal sound link: edit the page text with `update-document` on `JournalEntry.<jid>.JournalEntryPage.<pid>` and insert `@Sound[/sounds/door-creak.ogg]{Creaking door}` into `text.content`. Read the current `text.content` first and send the whole new HTML.
- Settings: `set-setting {"module":"monks-sound-enhancements","key":"playsound-combat","value":true,"reason":"Play monster sounds on their turn"}`. `actor-sounds` and `item-sounds` need every client to reload; tell the GM.
- Playing or stopping a sound: no generic tool can play audio. Use the module commands below if listed; otherwise tell the GM to click the speaker on the Token HUD.

### Monk's Active Tiles action

Registered as `registerTileAction('monks-sound-enhancements', 'actor-sound', ...)`; MATT stores module actions as `"<namespace>.<name>"`, so the stored action key is `monks-sound-enhancements.actor-sound` (name "Play Actor Sound", group "Monk's Sound Enhancements"). One control: `data.entity` (entity selector offering a specific token, `within`, `players`, `previous`, `tagger`). It calls `playSound()` on each resolved TokenDocument, which toggles: it starts the sound, or stops it if that token's sound is already playing. Example action entry in the tile's `flags.monks-active-tiles.actions` array: `{"action":"monks-sound-enhancements.actor-sound","data":{"entity":{"id":"token","name":"Triggering Token"}},"id":"<16-char id>"}`. Use the `monks-active-tiles` skill for the full tile/action/entity format; read an existing tile first to match it.

## Module commands

Check `list-module-commands {"module":"monks-sound-enhancements"}` first; use only commands it lists. Proposed:
- `play-token-sound {token, action?}`: `token` = TokenDocument UUID (`Scene.<sid>.Token.<tid>`, from `get-selection` or `list-placeables {"type":"tokens"}`); `action` = `toggle` (default), `play` or `stop`. Plays the token's actor sound on every client. `play` does nothing if the GM client already tracks it as playing; `stop` does nothing if it does not (see the stop pitfall). Needs approval; reason e.g. "Dragon roars as it lands".
- `play-item-sound {item, action?}`: `item` = Item UUID with a `sound-effect` flag; same actions.
If neither is listed, no tool can play audio: tell the GM to click the Token HUD speaker.

## Pitfalls

- **pf2e sheets.** The sheet buttons hook `renderActorSheetV2` (types `npc`, `creature`, `minion`, plus `character` under `everyone`) and `renderDocumentSheetV2` (items). pf2e hazards, familiars, loot and vehicles never get the actor sheet button. If a pf2e sheet doesn't show the speaker header button, set the flags with update-document. The Token HUD button still works for any non-`character` actor in `npc` mode (`character` too in `everyone` mode) as long as the flag is set.
- **Item play button** is inserted into `.inventory-list` rows before an `equip` control. That markup may not match the pf2e sheet, so the button may not appear in pf2e. Nothing else in the module plays item sounds (no HUD, no MATT action).
- The Token HUD button appears only when the actor has a `sound-effect` flag. Setting `actor-sounds` to `none` hides it.
- Volume 0 is treated as 1. To mute, remove the sound instead.
- Effects play at `volume × globalSoundEffectVolume` on each browser. A player who set that slider to 0 hears nothing.
- Playing state is in memory only (`soundeffect` on each client's TokenDocument/Item object). Stopping broadcasts a stop to other clients only from the client that started the sound; a client that merely received the play stops just its own copy. After a reload the reloaded client has lost track of sounds still playing elsewhere: have the client that started it stop it, toggle it on and off again from the GM (play, then stop broadcasts the stop), or wait for it to end.
- MATT "Play Actor Sound" control filters picks with the global `Token` class. If picking a specific token in the MATT dialog fails on v14, use the `token` (Triggering Token) / `within` / `players` options instead.
- `@Sound` click handling is bound on the `renderJournalPageSheet` hook (the v1 sheet name). On v14 core page sheets the link renders but clicking may do nothing. Verify with the GM before relying on it; a PlaylistSound is the reliable alternative.
- Wildcards are expanded with the file browser (`data`, Forge or S3) by the client that starts the sound. A pattern with no matches plays nothing; a browse error shows an error notification.
- `@Sound` links and the Sounds-tab preview play only for the person who clicks; they never broadcast.
- Hidden playlists and hidden names are hidden from non-owners only. A player with Owner permission on the playlist still sees it and its track names; Observer does not.
- The Playlist sheet's selective compendium import, track preview, multi-delete and drag-copy/move exist only in the module's UI. For the same result with tools, create/delete `PlaylistSound` documents with create-document/delete-document.
- v14: the module re-registers the Playlist sheet and replaces `CONFIG.ui.playlists`. Another module that also replaces the Playlists sidebar may conflict.

Source: https://github.com/ironmonk108/monks-sound-enhancements, tag 14.01 (commit a364bff93168dc46b3679abafdad4145c584059b). Defaults: actor-sounds npc, item-sounds everyone, playsound-combat false.
