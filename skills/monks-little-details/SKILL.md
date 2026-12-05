---
name: monks-little-details
description: Monk's Little Details (module id monks-little-details) is a bundle of interface quality-of-life tweaks for Foundry: labelled/sorted Token HUD status effects, extra custom statuses, GM teleport-move with the M key, find-my-token button, file-picker quick links, compendium type filters, scene/player colour palette, pause border, chat notify highlight, dual-monitor window placement, batch compendium image update. Use when the GM mentions Little Details, MLD, the Token HUD status list, extra statuses or Edit Effects, the M movement key, quick links, pause border, Update Images, or asks to toggle any of these settings.
---

# Monk's Little Details (monks-little-details) v14.01

Almost everything in this module is client-side UI behaviour driven by world/client
settings. It stores almost no data on scene or actor documents. Your job is mostly
to explain features, read settings, and change settings with `set-setting`.

Not in this module any more (README "Where have my features gone?"): actor sounds
(Monk's Sound Enhancements), bloodsplats (Monk's Bloodsplats), chat timer (Monk's
Chat Timer), combat turn marker (Monk's Combat Marker), combat automation (Monk's
Combat Details). Point the GM to those modules instead of describing them here.

## What it does in play

- **Token HUD status effects** (`alter-hud`): shows the name next to each status icon
  and sorts them alphabetically (`sort-statuses`: rows / columns / none). On pf2e the
  name is inserted after each icon; the "Clear All" button is NOT added on pf2e (source skips it for
  `game.system.id === "pf2e"`), even though the `clear-all` setting exists.
  `alter-hud-colour` highlights active statuses (default off on pf2e).
- **Extra statuses** (`add-extra-statuses` + hidden `additional-effects`): adds custom
  status entries to `CONFIG.statusEffects` at load. On pf2e the default list is empty,
  so enabling the toggle alone adds nothing; the GM adds entries in
  Settings > Module Settings > Monk's Little Details > "Edit Effects" (id, name, image).
- **Invisible icon** (`change-invisible-image`): replaces the token "hidden" control
  icon with `modules/monks-little-details/icons/invisible.svg`.
- **GM teleport move**: GM holds the `movement-key` keybinding (default M) and clicks
  a map spot (or drags): selected tokens jump there with no animation, ignoring walls
  and movement cost, clamped to the scene bounds, grid-snapped. Fog between the two
  points is not revealed. GM-only (keybinding is restricted).
- **Release targets**: keybinding `release-targets`, default Alt+T, untargets all your targets.
- **Key swap tool** (`key-swap-tool`, off by default, reload): hold a key to briefly switch
  control layer, Shift+key to switch permanently. Defaults: G tokens, H tiles, J lighting,
  K sounds; templates/drawings/walls/regions/notes have no default key. Rebind under
  Configure Controls.
- **Find my Token** (`find-my-token`, client): button on the Token controls that pans to
  and selects your owned tokens, cycling on repeated clicks within 2 s.
- **Scene / player palette** (`scene-palette`): palette button next to Scene Config
  background colour and User Config player colour, offering the 5 dominant colours of
  the scene background / avatar.
- **File picker quick links** (`add-quicklinks`): star a folder to favourite it; the last
  folders used are remembered (25 total). `remove-favorites` hides core favourites.
- **Compendium sidebar**: `compendium-additional` ("sorting by type and source")
  installs the compendium type-filter code and, if no compendium sort mode is stored
  yet, sets core `collectionSortingModes.CompendiumPacks` to `"t"`. `compendium-shortcuts`
  adds type filter buttons (Actor, Adventure, Cards, Item, JournalEntry, Macro,
  Playlist, RollTable, Scene); they are only added when `compendium-additional` is
  also on. `compendium-view-artwork`: image button on scene
  compendium entries opens the scene background as an image popout.
- **Chat / sidebar**: `show-notify` keeps the unread pip until you open the chat tab;
  `highlight-notify` highlights the whole tab button instead (only takes effect while
  `show-notify` is on). Chat timestamps get a
  full date/time tooltip. The last sidebar tab and expanded state are restored on load.
- **Pause border** (`pause-border`, `pause-border-colour`): coloured border around the
  screen while paused.
- **Darkness progress** (`lighting-progress`): GM sees a progress notification while
  scene darkness animates.
- **Open actor** (`open-actor`): opening the actor sidebar popout opens the player's own
  character sheet (players) or the last actor sheet viewed (GM).
- **Dual monitor** (`dual-monitor`, client): new windows centre on the left or right half.
- **Misc UI**: "Copy image file path" header button on document sheets with an image;
  Apply button and remembered size in the macro editor; folder context menu
  "Clear Folder" (GM, deletes the documents directly in that folder, not subfolders);
  Module Management colours dependency tags and lists "Supports:"; window and chat
  CSS changes; directory padding; main menu closes on click.
- **Update Images** (settings menu, GM): batch-sets `img`, `prototypeToken.texture.src`
  (and sound flag) of every actor in one Actor compendium by matching file names in
  up to 3 avatar folders and 3 token folders. Unlocks the pack temporarily. UI only.
- **Transform into this Actor** context option exists only for dnd5e; not on pf2e.

## Data model

Settings are the main state; see [settings.md](settings.md) for every key.

Document flags, namespace `flags.monks-little-details`:

| Document | Key | Type | Written by |
|---|---|---|---|
| User | `quicklinks` | array of `{target: string folder path, favorite: bool}` | file picker |
| User | `sidebar-tab` | string tab name | sidebar tab change |
| User | `sidebar-expanded` | bool | sidebar collapse |
| User | `last-actor` | string Actor UUID | any actor sheet render |
| User | `findTime`, `findIdx` | number (ms timestamp), number | Find my Token |
| User | `macro-window-size` | `{<macroId>: {width, height}}` | macro editor |
| User | `compendium`, `avatar1..3`, `sound-folder` | strings | Update Images form |
| User | `token{i}` (literal key, a source bug) | string | Update Images form |
| Actor (compendium) | `sound-effect` | string audio path | Update Images (legacy; playback lives in Monk's Sound Enhancements) |

No flags are written on scenes, tokens, tiles, walls, items or chat messages.
These user flags are housekeeping; there is normally no reason to edit them, and
`update-document` refuses User documents anyway.

## Inspect

- Is it active and which version: `list-modules {"activeOnly": true}` and look for
  `monks-little-details`.
- All settings with current values: `get-settings {"module": "monks-little-details"}`.
  Always read current values this way before explaining behaviour; do not assume defaults
  (several defaults differ on pf2e, and GMs often change them).
- Custom extra statuses: the `additional-effects` entry of `get-settings` (array of
  `{id, name, img}`).
- A user's quick links or last actor (read-only):
  `get-document-raw {"uuid": "User.<userId>", "path": "flags.monks-little-details"}`.
  `world-info` lists the users who are online; ask the GM for other user ids.

## Change

All changes go through `set-setting` (GM approval dialog). Examples:

```
set-setting {"module": "monks-little-details", "key": "pause-border-colour", "value": "#FF5722", "reason": "Make the pause border orange"}
set-setting {"module": "monks-little-details", "key": "sort-statuses", "value": "columns", "reason": "Sort Token HUD statuses in columns"}
set-setting {"module": "monks-little-details", "key": "directory-padding", "value": 6, "reason": "Wider sidebar folder indent"}
```

Add custom statuses (pf2e): write the whole array, then enable the toggle; both need a reload.

```
set-setting {"module": "monks-little-details", "key": "additional-effects",
  "value": [{"id": "marked", "name": "Marked", "img": "modules/monks-little-details/icons/beams-aura.svg"}],
  "reason": "Add a 'Marked' status to the Token HUD"}
set-setting {"module": "monks-little-details", "key": "add-extra-statuses", "value": true, "reason": "Show extra statuses"}
```

- Read the current array first and append; the setting is replaced, not merged.
- Every entry needs non-empty `id` and `name`, otherwise it is ignored. At ready the
  module stores each entry as `CONFIG.statusEffects[<id>] = entry`; on pf2e it skips an
  entry only when `CONFIG.statusEffects[<id>]` is already set. Use unique ids that are
  not pf2e condition slugs (e.g. not `frightened`), and after the reload check the
  Token HUD to confirm the entry actually shows up. `img` is an image path; the module ships icons in
  `modules/monks-little-details/icons/` (e.g. `smitten.svg`, `grab.svg`, `turtle.svg`,
  `running-shoe.svg`, `enrage.svg`, `stone-pile.svg`, `beams-aura.svg`, `dodging.svg`).
- These are plain token status markers, not pf2e conditions: they have no rules effect.
  For real pf2e conditions use `set-condition`.

Things with a tool equivalent:
- Move tokens (roughly what the M key does): `update-document` on the Token UUID with
  `{"x": <px>, "y": <px>}`. Coordinates are top-left pixels; get them from
  `list-placeables {"type": "tokens"}`. This is a plain document update, not the
  module's no-animation teleport, so the token may animate across the map.
- Clear a folder (what "Clear Folder" does): `delete-document` per document in it; each needs approval.

Only the module's UI can: run Update Images, add or favourite quick links, edit
effects through the Edit Effects dialog (or use `set-setting` as above), use the
palette picker, rebind keys (Configure Controls; keybindings are not settings).

## Module commands

None. The module exposes only the global `game.MonksLittleDetails` class (UI helpers,
no documented API); nothing it does needs a command beyond the generic tools.

## Pitfalls

- `requiresReload: true` settings: `alter-hud`, `add-extra-statuses`,
  `change-invisible-image`, `core-css-changes`, `compendium-additional`,
  `compendium-shortcuts`, `reposition-collapse`. `key-swap-tool` and `show-notify` are
  also only read at startup. After changing these, tell the GM every client must
  reload (F5) to see the change.
- `additional-effects` is only applied at load (or on Edit Effects submit in that browser).
- Client-scope settings (`sort-statuses`, `sort-by-columns`, `find-my-token`,
  `show-notify`, `highlight-notify`, `dual-monitor`) are per browser. `set-setting`
  changes them only for the GM client it runs in; each player sets their own in
  Configure Settings. `sort-by-columns` is hidden and only changes the default of
  `sort-statuses`.
- `find-my-token` is registered with default `true`, then at ready each client
  overwrites that default to `!game.user.isGM` (off for the GM, on for players), so
  the `default` reported by `get-settings` may not be `true`.
- `window-css-changes` defaults off when `pf2e-dorako-ui` is active.
- pf2e: no Clear All button on the Token HUD; no Transform context menu; extra statuses
  default empty.
- v14: scene image features read `scene.levels.sorted[0].background.src` (first level).
- The "Where have all of my features gone? Click here" link in Module Settings calls
  `ModuleWarning`, which is not imported in 14.01, so the link likely does nothing; use
  the README list above instead.
- Teleport move is GM-only and requires the token(s) to be selected on the GM's canvas.

Source: https://github.com/ironmonk108/monks-little-details, tag 14.01 (commit 637a78d).
