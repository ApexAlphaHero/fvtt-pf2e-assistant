---
name: dungeon-draw
description: Dungeon Draw (module id "dungeon-draw") adds a map-drawing layer to Foundry scenes - rooms, interior walls, doors, secret doors, windows, invisible walls, stairs and theme overlays - saved in a "Dungeon Draw" journal entry and auto-converted into Foundry walls. Use when the GM mentions Dungeon Draw, the dungeon/cave toolbar, Draw Map, Theme Painter, Generate a Dungeon, Save to Tile/Scene Background, the "Dungeon Draw" map note or journal, or asks why walls appear, vanish or get recreated on a hand-drawn dungeon scene.
---

# Dungeon Draw (dungeon-draw) 5.0.0

**It may be installed but not active in the world.** Before relying on anything below, call
`mcp__foundry__list-modules` (no `activeOnly`) and check the `dungeon-draw` entry.
If it is inactive:
- Its settings are not registered (`get-settings {"module":"dungeon-draw"}` returns
  "No settings"), nothing is drawn, and its toolbar does not exist.
- Data it wrote earlier (journal entries, map notes, flagged walls) still exists and
  the walls still block movement/vision as normal Foundry walls.
- Do not try to activate it yourself (no set-setting on core settings). Tell the GM:
  Game Settings > Manage Modules > tick Dungeon Draw > Save (the world reloads).

## What it does in play

- Adds a "Dungeon Draw" scene-control group (dungeon icon) with a toolbar. Visible to
  the GM, and to Trusted Players when `allowTrustedPlayer` is on.
- Tools (all in the module's own canvas UI): Draw Map with shapes Rectangle (Q),
  Polygon (W), Ellipse (E), Freehand (R), Grid Painting (T); Interior Wall (A),
  Door (S), Secret Door (D), Invisible Wall (F), Stairs (G), Window (H), Theme
  Painter (Z). Add mode (1) / Remove mode (2); removing walls/doors/themes/stairs is a
  selection rectangle. Interior Wall, Invisible Wall and Theme Painter have a
  right-click shape menu (line/square/ellipse/polygon; theme painter also grid).
- Buttons: Undo / Redo (Ctrl+Z / Ctrl+Y), Snap to Grid toggle (shown only when
  the client setting `snapToGrid` is on), Generate a Dungeon, Configure (dialog
  titled "Dungeon Settings"), and GM-only Save to Scene Background, Save to Tile, Clear Drawing (keep
  walls), Clear All.
- Generate a Dungeon: algorithms `2d-dungeon`, `rot-js-cellular`, `dungeoneer` with
  height/width, room count, min/max room size, center exits, circular paths,
  doors, connect caves, smoothing. Generating first wipes the current drawing
  (Clear All semantics without the confirm dialog, config kept), or creates a new
  dungeon if the scene has none.
- Every save (GM client only, when `makeFoundryWalls` is on) rebuilds the scene's
  Foundry walls from the drawing: room outlines, interior walls, doors, secret doors,
  windows, invisible walls.
- The map is rendered on its own canvas layer below the scene background (per the
  README and the layer's zIndex): a scene background image covers it, and tiles
  sit on top of it.
- Configure: per-scene look (colors, thicknesses, shadows, floor/wall textures,
  secret-door display, stairs, 3D Canvas textures) and themes (20 built-in, plus
  custom themes saved/edited/copied/deleted/imported/exported in the dialog).
  Clicking a theme replaces the scene's drawing config with that theme's config.
  When a GM picks a theme or saves Configure, the module also updates the scene's
  background colour (and tries to set grid colour/alpha, see pitfalls).

## Data model

Full field reference: [data-reference.md](data-reference.md).

1. **JournalEntry** (one per drawn scene), in a JournalEntry folder named
   `Dungeon Draw`, named after the scene at creation time. Flags under
   `flags.dungeon-draw`:
   - `dungeonVersion`: string `"1.0"` - marks it as a dungeon journal.
   - `dungeonState`: a **JSON string** (not an object) with keys `wkt` (room
     geometry as WKT MULTIPOLYGON/POLYGON text, or null), `themeAreas`, `doors`,
     `secretDoors`, `interiorWalls`, `interiorWallShapes`, `invisibleWalls`,
     `invisibleWallShapes`, `stairs`, `windows`, `config`.
   - The journal normally has no pages. When a GM client loads the scene, the
     module takes the first `text` page that has content, parses it as an old
     (pre-flag) dungeon state, writes it to the flag and deletes the page.
2. **Note** on the scene that links scene -> journal: `entryId` = the journal id,
   `text: "Dungeon Draw"`, at `x: 50, y: 50`, created with an `icons/svg/cave.svg`
   icon. It has no flags; find it by `entryId`/text, not by flag. The module finds the dungeon by scanning the scene's notes for the first
   one whose journal has `flags.dungeon-draw.dungeonVersion`. Both are created the
   moment someone starts drawing on a scene without one.
3. **Wall** documents created by the module: `flags.dungeon-draw.dungeonVersion =
   "1.0"`. `door`: 0 wall, 1 door, 2 secret door. Windows: `sight` = PROXIMITY with
   `threshold.sight: 10, attenuation: true`. Invisible walls: `light: 0, sight: 0`
   (block movement and sound only). Optional extra flags:
   `flags.levels-3d-preview.*` when `3DCanvasEnabled` is on, and
   `flags.tagger.tags: [<tag>, "<tag>-<type>"]` when `taggerEnabled` is on and
   `taggerTag` is non-blank (types: wall, door, secret-door, window,
   interior-wall, invisible-wall).
4. Coordinates in the state and in wall `c` are canvas pixels (including scene
   padding), segments as `[x0, y0, x1, y1]`.
5. Undo/redo history is in memory on each client; it is not stored and is lost on
   reload.

## Settings

Read current values with `get-settings {"module":"dungeon-draw"}` (only works while
the module is active); never assume defaults.

| key | scope | default | effect |
|---|---|---|---|
| `allowTrustedPlayer` | world | true | Trusted Players see and use the toolbar |
| `makeFoundryWalls` | world | true | Rebuild Foundry walls on every save |
| `3DCanvasEnabled` | world | true | Add `levels-3d-preview` flags to walls; extra 3D fields in Configure |
| `taggerEnabled` | world | false | Add Tagger tags to created walls (needs the Tagger module) |
| `taggerTag` | world | `"dungeon-draw"` | Base tag for Tagger |
| `snapToGrid` | client | true | Shows the Snap to Grid toggle; snapping needs both this and the toggle |
| `snapMode` | client | `"vertex"` | `vertex`, `vertex_center`, `vertex_midpoint`, `all` |
| `customThemes` | client, hidden | `"{}"` | JSON string of custom themes |
| `themePainterTheme` | client, hidden | `"module.cavern"` | `module.<key>` or `custom.<name>` |
| `releaseNotesVersion` | client, hidden | `""` | internal |

Client-scoped settings live in each user's browser. `get-settings`/`set-setting`
reach the assistant's own client, not the GM's, so do not change them for the GM;
tell the GM to use Configure Settings > Dungeon Draw (or the Configure dialog for
themes). Custom themes are per browser: a GM on another machine will not see them.

## Inspecting with the tools

1. Is it on? `list-modules {}` -> `dungeon-draw` active?
2. Find the dungeon on a scene (default: the viewed scene):
   `list-placeables {"type":"notes","query":"Dungeon Draw"}` (add `"scene"` for
   another scene). Then
   `get-document-raw {"uuid":"<note uuid>","path":"entryId"}`.
   Alternatively `search-journals {"query":"<scene name>"}` and look for entries in
   the "Dungeon Draw" folder.
3. Confirm it is a dungeon journal:
   `get-document-raw {"uuid":"JournalEntry.<id>","path":"flags.dungeon-draw.dungeonVersion"}`.
4. Read the drawing:
   `get-document-raw {"uuid":"JournalEntry.<id>","path":"flags.dungeon-draw.dungeonState","maxChars":20000}`.
   It is one string; parse it mentally. Count `doors`, `secretDoors`, `windows`,
   etc. to summarise; report `config` values the GM asks about. Freehand/ellipse
   geometry makes it large; if truncated, summarise only what you saw.
5. Module walls on a scene:
   `list-placeables {"type":"walls","flag":"dungeon-draw","limit":500}`; inspect one
   with `get-document-raw {"uuid":"<wall uuid>"}` (`door`, `ds`, `sight`, `flags`).
   A detached wall can still show an empty `dungeon-draw` flag namespace; only
   walls with `flags.dungeon-draw.dungeonVersion` are managed.
6. Find every dungeon scene: get scene ids from `world-info`, then
   `list-placeables {"type":"notes","query":"Dungeon Draw","scene":"<id>"}` per
   scene; or `search-journals {"query":"<scene name>"}` for entries in the
   "Dungeon Draw" folder.

## Changing it with the tools

Drawing, generating, undo/redo, themes, Save to Tile/Scene Background and Clear
All are only possible in the module's own canvas UI (Save to Tile/Scene
Background and the clear buttons are GM-only). Tell the GM which button to press. What you can do safely:

- **Door state** of a module door (open/close/lock) - fine, `ds` is not compared:
  `update-document {"uuid":"Scene.<s>.Wall.<w>","changes":{"ds":1},"reason":"Open the door the GM named"}`
  (0 closed, 1 open, 2 locked).
- **Detach walls from Dungeon Draw** so later edits are kept (the same flag
  removal the "Clear Drawing (keep walls)" button does for every wall, but for one
  wall and without resetting the drawing):
  `update-document {"uuid":"Scene.<s>.Wall.<w>","changes":{"flags.dungeon-draw.-=dungeonVersion":null},"reason":"Stop Dungeon Draw from rebuilding this wall"}`.
  Do this before editing a module wall's position, type, sense values or flags.
- **Let a Trusted Player edit a GM-made dungeon**: give ownership of the journal:
  `update-document {"uuid":"JournalEntry.<id>","changes":{"ownership.<userId>":3},"reason":"Let <player> edit the Dungeon Draw map"}`.
- **Unlink a dungeon from a scene**: `delete-document` the Note (the drawing
  disappears on next canvas load; the journal and walls remain). Delete the journal
  too to discard the drawing. Warn the GM first (see pitfalls about walls).
- **World settings**: e.g. `set-setting {"module":"dungeon-draw","key":"makeFoundryWalls","value":false,"reason":"Stop Dungeon Draw replacing hand-edited walls"}`.
  The toolbar visibility for `allowTrustedPlayer` updates when scene controls
  re-render (players may need to reload).
- **Editing `dungeonState` directly**: avoid. Only if the GM insists on a config
  value (e.g. `floorColor`) and you read the whole string untruncated: change only
  that key and write back the complete string with
  `update-document {"uuid":"JournalEntry.<id>","changes":{"flags.dungeon-draw.dungeonState":"<full JSON string>"},"reason":"..."}`.
  Clients viewing that scene re-render from it, except the client that made the
  update (it shows the change on its next scene load). Walls are not rebuilt
  until a GM next changes the drawing in the module UI. Never hand-edit `wkt` or the segment arrays. Prefer telling
  the GM to use Configure.
- **Creating a dungeon from scratch** with create-document is not supported. To
  build a new rooms-and-hallways scene from a description, use the
  scene-from-prompt skill (map-generate, map-build, map-create-scene). For an
  uploaded map, use map-import. Otherwise let the GM start drawing; the module
  creates the folder, journal and note itself.

## Module commands

None. The module has no public API (no `game.modules.get("dungeon-draw").api`);
its functions sit on `canvas.dungeon`, act on whatever scene that client is
viewing, and depend on in-memory undo history.

## Pitfalls

- **Walls get replaced.** On each save the module collects every wall on the scene
  with `flags.dungeon-draw.dungeonVersion`, keeps those whose `c`, `door` and
  entire `flags` object exactly match what it would generate, deletes the rest and
  creates new ones. Any edit to a flagged wall's coordinates, door type, or flags
  (including flags added by other modules, e.g. Levels wall heights or Monk's Wall
  Enhancement) is lost on the next Dungeon Draw edit. Other fields like `move`,
  `sound` or `ds` survive only as long as the wall is not recreated. Detach the
  wall first (above) or turn off `makeFoundryWalls`.
- **Deleting the Note/journal orphans walls**; if anyone then starts drawing on that
  scene, a new empty dungeon is created and its first save deletes **all**
  flagged walls on the scene.
- Walls are only made by a GM client, during that GM's own save (draw, undo/redo,
  Configure, clear, generate). A Trusted Player drawing alone updates the drawing
  but walls wait until a GM makes a change in Dungeon Draw.
- Only one editor at a time; the README warns simultaneous editors trample each
  other's changes and can cause save errors.
- Never add a text page to a Dungeon Draw journal: a GM loading the scene parses
  the first text page as an old dungeon state (JSON) and deletes it; non-JSON
  content breaks loading.
- Scene background image hides the drawing (layer is underneath). After "Save to
  Scene Background" the PNG `<scene name>-dungeon.png` is uploaded to the Data root
  and set as `background.src`; later drawing edits are hidden under it until the
  GM clears or re-saves the background. "Save to Tile" uploads
  `<scene name>-dungeon-tile-<timestamp>.png` and creates a Tile at the drawing's
  bounds (it does nothing if there are no rooms); the live drawing still renders
  underneath, so the GM may want Clear Drawing (keep walls) afterwards.
- Theme pick / Configure save (GM only) writes `backgroundColor` and legacy
  top-level `gridColor`/`gridAlpha` to the scene; on v14 the grid change may not apply (the code also reads a
  non-existent `sceneGridAlpha`). If the GM wants grid colour/opacity, check
  `get-document-raw {"uuid":"Scene.<id>","path":"grid"}` and set `grid.color` /
  `grid.alpha` with update-document.
- `3DCanvasEnabled` defaults to true, so walls carry `levels-3d-preview` flags even
  when 3D Canvas is not installed; harmless.
- Secret doors are `door: 2` walls. The drawing shows them per `secretDoorStyleGM` / `secretDoorStylePlayer` (`door`,
  `secret`, `wall`); the wall itself is what blocks.
- Invisible walls have `sight: 0, light: 0` but still block movement and sound.
- Version 5.0.0 requires Foundry 14 exactly (compatibility min/max 14).

Source: https://github.com/mcglincy/dungeondraw-foundry-vtt at tag 5.0.0
(commit e590e02b0e90f2c5f4cc9572cfa097d769daef60).
