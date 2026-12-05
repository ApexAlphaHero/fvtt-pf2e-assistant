---
name: multiface-tiles
description: Multiface Tiles (multiface-tiles) is a small Foundry VTT module that stores a list of alternative images on a Tile and adds Tile HUD buttons to add, remove and click-swap between them and the tile's original image (sprung traps, opened trap doors, changed scenery). Use when a GM mentions Multiface Tiles, alternative/alt tile images, tile faces, swapping or cycling a tile's image, the "Original Tile Image" thumbnail, or wants to list, add, remove or switch a tile's alternative images through the tools.
---

# Multiface Tiles (multiface-tiles) 14.002, Foundry v13-v14

The module is one script (~130 lines). It has **no settings, no public API, no macros,
no chat output and fires no hooks of its own** (it only listens to core `renderTileHUD`
and `canvasReady`). Everything is driven by three flags on Tile
documents plus the core field `texture.src`. Zero module commands exist or are needed:
every operation maps to a plain `update-document` on the tile.

## What it does in play

- On the **Tile HUD** (right-click a tile as GM) it adds, in the middle column:
  - a **plus** icon ("Add alternative image"): opens a FilePicker (images and videos);
    the picked path is appended to the tile's alternative image list.
  - a **minus** icon ("Remove alternative image"), shown only when the list is not
    empty: toggles "remove mode". In remove mode, clicking a thumbnail deletes that
    image from the list instead of switching to it. The original-image thumbnail still
    switches the image in remove mode; it cannot be removed.
  - one **thumbnail per alternative image**, then a thumbnail for the **original
    image**. Clicking a thumbnail sets the tile's `texture.src` to that path. `.webm`
    entries show a generic video icon as the thumbnail. The thumbnail matching the
    current `texture.src` is highlighted (original if the current image is not in the
    list).
- On `canvasReady` it preloads every path in `altImages` of every tile on the viewed
  scene (not `originalImage`).
- Swapping changes the tile for **everyone** (it is a normal document update). There is
  no per-player view, no animation and no transition.
- The README's "right click and go" means: right-click to open the Tile HUD, then
  left-click a thumbnail. There is no keybinding and no "cycle next" control in the code
  (the tooltip string "Cycle alternative image" exists in lang/en.json but is unused).

## Data model

All flags live on **Tile** documents (`Scene.<sceneId>.Tile.<tileId>`), namespace
`flags.multiface-tiles`:

| Key | Type | Meaning |
|---|---|---|
| `altImages` | array of string | File paths of the alternative images, in HUD order. Missing = none. |
| `originalImage` | string | Path shown as the "Original Tile Image" thumbnail. Set automatically. |
| `imageRemove` | `true` or absent | Remove-mode toggle of the HUD minus button. UI state only. |

The image actually displayed is the core field `texture.src`. The module never stores
"which face is active"; it compares `texture.src` with the list.

How `originalImage` is maintained (on every Tile HUD render, GM side):
1. If `originalImage` is unset (or empty), it is set to the current `texture.src`.
2. If `texture.src` differs from `originalImage` **and is not in `altImages`**, then
   `originalImage` is overwritten with the current `texture.src`.

So any image change made outside the module (Tile config, another module, or your own
`update-document`) to a path that is not in `altImages` silently becomes the new
"original" the next time a GM opens that tile's HUD. Path comparison is exact string
equality (case and prefix matter).

## Inspect with the tools

1. Find tiles that use the module on the GM's current scene, or a named scene:
   - `list-placeables {"type":"tiles","flag":"multiface-tiles"}`
   - `list-placeables {"type":"tiles","scene":"<scene name>","flag":"multiface-tiles"}`
   - If the GM names a tile you cannot find by flag, list all tiles without `flag`
     (optionally `query`) and pick by image/name, then check its flags.
2. Read one tile's data:
   - `get-document-raw {"uuid":"Scene.X.Tile.Y","path":"flags.multiface-tiles"}`
   - `get-document-raw {"uuid":"Scene.X.Tile.Y","path":"texture.src"}`
3. Report to the GM: the current image (`texture.src`), whether it is the original or
   alternative #n (1-based, HUD order), and the list. Use only file names when paths
   are long.

## Change with the tools

All of these are `update-document` on the Tile UUID and show the GM an approval dialog;
give a concrete `reason`.

**Switch the tile to an alternative image** (what clicking a thumbnail does). Use a path
copied exactly from `altImages` or `originalImage`:
```json
{"uuid":"Scene.X.Tile.Y",
 "changes":{"texture.src":"worlds/myworld/maps/trap-sprung.webp"},
 "reason":"Show the sprung pit trap (Multiface alt image 1)"}
```

**Switch back to the original**: same call with the `originalImage` value.

**Add alternative images**: read `altImages` first, then write the **whole array**
(arrays are replaced, not merged):
```json
{"uuid":"Scene.X.Tile.Y",
 "changes":{"flags.multiface-tiles.altImages":[
   "worlds/myworld/maps/trap-sprung.webp",
   "worlds/myworld/maps/trap-open.webm"]},
 "reason":"Add two Multiface alternative images to the trap tile"}
```
- The path must be a file that exists and the client can load. The assistant cannot
  browse files with the tools above; ask the GM for the exact path, or copy it from
  another document. If unsure, tell the GM to use the HUD plus icon instead.
- If the tile has no `originalImage` yet, also set
  `"flags.multiface-tiles.originalImage"` to the current `texture.src` in the same call,
  so the original stays correct even before anyone opens the HUD.

**Remove one alternative image**: read `altImages`, then write the whole array without
that entry:
```json
{"uuid":"Scene.X.Tile.Y",
 "changes":{"flags.multiface-tiles.altImages":["worlds/myworld/maps/trap-sprung.webp"]},
 "reason":"Remove trap-open.webm from this tile's Multiface alternative images"}
```
If the list becomes empty, also delete the remove-mode flag in the same call (the HUD
does the same):
```json
{"uuid":"Scene.X.Tile.Y",
 "changes":{"flags.multiface-tiles.altImages":[],
            "flags.multiface-tiles.-=imageRemove":null},
 "reason":"Clear Multiface alternative images from this tile"}
```
If the removed image is the one currently shown, the tile keeps showing it, and the next
HUD render turns it into the new `originalImage` (rule 2 above). Switch the tile to the
original first if that is not wanted.

**Remove the module's data from a tile entirely**:
```json
{"uuid":"Scene.X.Tile.Y",
 "changes":{"flags.-=multiface-tiles":null},
 "reason":"Remove all Multiface Tiles data from this tile"}
```

**Change which image counts as the original**: set `flags.multiface-tiles.originalImage`
to the new path. It is overwritten again by rule 2 if `texture.src` is then neither that
path nor in `altImages`.

**New tile with faces**: `create-document` with `documentName` `"Tile"`, `parent` the
scene UUID, and `data` holding `texture.src`, `x`, `y`, `width`, `height` and
`flags: {"multiface-tiles": {"originalImage": "<texture.src>", "altImages": [...]}}`.

Do not touch `imageRemove` except to delete it; it only controls HUD button state.

## Pitfalls

- **Always add a path to `altImages` before switching `texture.src` to it** if the GM
  wants to be able to switch back from the HUD. Otherwise rule 2 makes the new image the
  "original" and the old original is lost from the HUD (it is still recoverable only if
  you noted the old path).
- **Preloading** happens only on `canvasReady`. Images added via `update-document` (or the
  HUD) are not preloaded until the scene is loaded again, so the first switch to them
  loads the texture on demand. Not an error.
- **Path must match exactly** for the HUD highlight and rule 2. Copy paths verbatim from
  the flags; do not re-encode spaces or change case.
- **No automation.** The module cannot swap images on a trigger, timer, combat round or
  token movement. For automatic swaps use Monk's Active Tile Triggers (it has its own,
  separate image list under `flags.monks-active-tiles.files` and a "Switch Tile Image"
  action; see the `monks-active-tiles` skill). MATT does not read Multiface's list. If MATT
  switches a tile to an image that is not in Multiface's `altImages`, the next HUD open
  rewrites Multiface's `originalImage` to that image.
- **GM only.** The HUD controls and the automatic `originalImage` writes need permission to
  update the tile; players do not get them.
- **Foundry v14 / pf2e.** 14.002 targets v13-v14 (minimum 13, maximum 14). It uses
  `texture.src` (not the old `img`) and the v13+ FilePicker; it has no pf2e-specific code.
  Nothing needs a page reload after flag changes.
- The **FilePicker** (browsing and uploading images) exists only in the module's HUD UI;
  the assistant cannot open it.

Source: https://git.gay/Freeze026/multiface-tiles, tag 14.002 (commit adca074),
files module.json, scripts/main.js, lang/en.json, readme.md, CHANGELOG.md.
