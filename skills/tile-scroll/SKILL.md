---
name: tile-scroll
description: Tile Scroll (module id "tile-scroll") is a Foundry VTT module by theripper93 that animates a tile's texture with a shader. It can scroll the texture in a direction, spin it around a pivot, repeat (tile) it, offset it, and shift it with camera parallax. All of it is stored as flags on the Tile document. Use when a GM mentions Tile Scroll or Parallaxia, or wants a scrolling, moving, flowing, rotating, spinning, repeating or parallax tile (rivers, lava, clouds, fog, conveyor belts, magic circles, vortexes), or asks why a tile is or isn't animating.
---

# Tile Scroll (tile-scroll)

## What it does in play
- Replaces the tile's render shader so that its texture moves inside the tile's fixed rectangle. The tile itself does not move, and its x/y/rotation are untouched.
- Effects: **scroll** (texture slides in a direction), **rotation** (texture spins around a pivot), **texture repeat** (the texture is tiled N times across the tile), **offset** (static texture shift), and **parallax** (the texture shifts as the camera pans).
- The animation runs off `game.time.serverTime`, so all clients see the same phase. It runs continuously, and nothing can start or stop it except changing the flags.
- The module has no settings, no compendium, no API and no macros. Everything is per-tile flags, which the GM edits in the **Tile Config** sheet: a "Tile Scroll" fieldset sits directly below the **Tint** field.
- module.json lists `lib-wrapper` as a required module, although the 5.0.0 code never calls it.

## Data model
The flags are on **Tile** documents (embedded in a Scene), under the namespace `flags.tile-scroll`. Every key is optional, and an unset key falls back to the default.

| Key | Type | Default | Meaning |
|---|---|---|---|
| `enableScroll` | boolean | false | Turns on scrolling. |
| `scrollDirection` | number (degrees) | 0 | Scroll angle. The UV offset grows along (cos θ, sin θ). |
| `enableRotate` | boolean | false | Turns on texture rotation around the pivot. |
| `scrollSpeed` | number | 1 | Shared by scroll **and** rotation. Divided by 10000 internally. Negative values reverse the motion. |
| `repeatx`, `repeaty` | number | `repeat` → 1 | How many times the texture repeats across the tile on each axis. |
| `repeat` | number | 1 | Legacy single-value repeat, used only when `repeatx`/`repeaty` are unset. The UI never writes it. |
| `pivotx`, `pivoty` | number (0–1) | 0.5 | Rotation centre as a fraction of the tile's width/height (0.5, 0.5 = tile centre, whatever the repeat). Keep x and y equal; see Pitfalls. |
| `offsetx`, `offsety` | number (UV) | 0 | Static texture offset. 1 = one full texture width or height. |
| `parallax` | number | 0 | Parallax strength. Internally it becomes `parallax / -10` × the camera position, normalised to the range -1..1 of the scene. 0 = off. |

Units, worked out from the shader:
- Scroll: `scrollSpeed: 1` moves the texture 0.1 texture-repeat per second, so one full cycle takes about 10 s. Speed 10 is about 1 s per cycle.
- Rotation: `scrollSpeed: 1` turns 0.1 rad/s, so one turn takes about 63 s. Speed 10 is about 6.3 s per turn.
- Direction: the angle is added to the texture **coordinates**, so the visible image drifts the opposite way. With 0° the image appears to move left, and with 90° it appears to move up (UV y points down). To make the image move right, use 180°, or keep the angle and negate the speed. If the GM reports the wrong direction, add 180° to the angle.
- If either `repeatx` or `repeaty` is 0, the texture wrap mode becomes CLAMP and the shader treats the 0 as 1. Use values of 1 or more for seamless repeating or scrolling.
- If scroll and rotate are both on, the scroll is applied first and the rotation second, and both use the same speed.

## Settings
There are none. The module registers no settings (`get-settings {"module":"tile-scroll"}` reports no settings for it), so do not call `set-setting` for it.

## Inspect
1. Confirm the module is active: `list-modules {"activeOnly": true}` and look for `tile-scroll`.
2. Find tiles that already use it on the current scene, or on a named one:
   `list-placeables {"type": "tiles", "flag": "tile-scroll"}`
   `list-placeables {"type": "tiles", "scene": "Scene.<id>", "flag": "tile-scroll"}`
   To find a tile by its image path: `list-placeables {"type": "tiles", "query": "river"}` (tiles have no name field).
3. Read one tile's config:
   `get-document-raw {"uuid": "Scene.<sid>.Tile.<tid>", "path": "flags.tile-scroll"}`
   An empty or missing result means every value is at its default, so the tile is not animated.
4. To check the image: `get-document-raw {"uuid": "Scene.<sid>.Tile.<tid>", "path": "texture"}`. Size and position are the top-level `width`, `height`, `x`, `y`; `get-document {"uuid": "Scene.<sid>.Tile.<tid>"}` gives a summary.

The module's shader is put on a tile when `enableScroll` or `enableRotate` is true, or when `parallax` is non-zero (the `drawTile` hook checks all three).

## Change
Use `update-document` on the Tile UUID with dot-path flag changes. These calls need GM approval, so give a clear `reason`.

Make a tile scroll so the water flows to the right, slowly, with the texture repeated 2×2:
```json
{"uuid": "Scene.<sid>.Tile.<tid>",
 "changes": {"flags.tile-scroll.enableScroll": true,
             "flags.tile-scroll.scrollDirection": 180,
             "flags.tile-scroll.scrollSpeed": 2,
             "flags.tile-scroll.repeatx": 2,
             "flags.tile-scroll.repeaty": 2},
 "reason": "Animate the river tile: scroll texture rightward at speed 2, repeat 2x2"}
```

Make a magic circle spin around its centre:
```json
{"uuid": "Scene.<sid>.Tile.<tid>",
 "changes": {"flags.tile-scroll.enableRotate": true,
             "flags.tile-scroll.scrollSpeed": 5,
             "flags.tile-scroll.pivotx": 0.5,
             "flags.tile-scroll.pivoty": 0.5},
 "reason": "Spin the summoning circle tile around its centre"}
```

Add parallax to a background layer, such as distant clouds:
```json
{"uuid": "Scene.<sid>.Tile.<tid>",
 "changes": {"flags.tile-scroll.parallax": 2},
 "reason": "Give the cloud layer tile a parallax shift as the camera pans"}
```

Stop the animation. Set the toggles to off rather than deleting the namespace:
```json
{"uuid": "Scene.<sid>.Tile.<tid>",
 "changes": {"flags.tile-scroll.enableScroll": false,
             "flags.tile-scroll.enableRotate": false,
             "flags.tile-scroll.parallax": 0},
 "reason": "Stop the Tile Scroll animation on this tile"}
```

Create a new animated tile: `create-document` with `documentName: "Tile"` and `parent: "Scene.<sid>"`:
```json
{"documentName": "Tile", "parent": "Scene.<sid>",
 "data": {"texture": {"src": "path/to/clouds.webp"}, "x": 0, "y": 0, "width": 2000, "height": 1500,
          "flags": {"tile-scroll": {"enableScroll": true, "scrollDirection": 0, "scrollSpeed": 1}}},
 "reason": "Add a scrolling cloud-shadow overlay tile"}
```
Use an image path the GM gives you. Do not invent asset paths.

Batch work, such as "make every lava tile flow": run `list-placeables` with a `query`, show the GM the list, and then send one `update-document` per tile.

## Module commands
None. The module has no public API, and all of its state is plain flags that `update-document` handles.

## Pitfalls
- **How live updates apply.** On a flag change the `updateTile` hook sets the shader from `enableScroll || enableRotate`, then calls `tile.object.draw()`, whose `drawTile` hook also checks `parallax`. Changes only refresh on clients currently viewing that scene; others pick them up when the scene is drawn. If a tile does not refresh, have the GM re-view the scene or press F5.
- **Don't delete the whole namespace** with `flags.-=tile-scroll`. The `updateTile` hook reads `tile.flags["tile-scroll"].enableScroll` without a guard, so a tile with no `tile-scroll` flags can make that hook throw, and the old shader can stay until a redraw. Set the toggles to off instead, as shown above.
- **Uneven pivots distort rotation.** The shader divides by the pivot per axis when computing the angle, so `pivotx` != `pivoty` gives a skewed, non-rigid spin rather than a clean rotation about that point.
- **One speed for both effects.** Scroll and rotation can't run at different speeds on the same tile. To get different speeds, use two stacked tiles.
- **The apparent direction is inverted** relative to the angle. See Units above.
- **Seams.** Scrolling and repeat only look seamless with a seamless or tileable texture. Small repeat values such as 0.5 zoom the texture in.
- **Tile position and rotation** come from Foundry's own tile fields (`x`, `y`, `rotation`), not from this module. The module rotates the texture inside the tile, not the tile.
- **The tile's own UI.** The GM can make every change by hand in Tile Config, in the "Tile Scroll" fieldset below Tint. The flags are the whole state, so the tools can do everything the UI can.
- **Foundry v14 only.** Release 5.0.0 declares compatibility with minimum and verified 14. It has nothing pf2e-specific.
- **Shader replacement.** The module swaps the tile mesh's shader class (`mesh.setShaderClass`) to its own subclass of Foundry's `PrimaryBaseSamplerShader`, and sets the texture wrap mode to REPEAT (CLAMP if a repeat value is 0).

Source: https://github.com/theripper93/tile-scroll at tag 5.0.0 (commit d51b7ad). Files read: module.json, scripts/config.js, scripts/main.js, languages/en.json, README.md.
