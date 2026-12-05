---
name: betterroofs
description: Better Roofs (betterroofs) is a small Foundry VTT module that adds three Tile options. "Reveals Fog of War" shows a high roof tile through fog when the controlled token can see it. "Occlusion Link Id" and "Occlusion Link Source?" make a group of roof tiles fade together. Its one world setting, Hover Fade, turns off the core fade when the mouse hovers over a roof. Use when a GM mentions Better Roofs, roofs showing through fog, linked or grouped roofs that should fade together, roof hover fade, or wants to inspect or set betterroofs flags on tiles.
---

# Better Roofs (betterroofs) v4.0.2, Foundry v14

The module has no public API, no macros and no chat output. Everything it does is
client-side rendering, driven by three tile flags and one world setting. It needs
`lib-wrapper` to be active.

## What it does in play

1. **Reveals Fog of War** (`flags.betterroofs.brMode`). On every sight refresh, for the
   **first controlled token** only, and only if that token has vision enabled
   (`sight.enabled`), each flagged tile is drawn white into the vision mask, so it
   shows through fog. All of these must be true:
   - the tile is not occluded at the moment (so no faded roof),
   - the tile is visible,
   - the token's elevation (or `losHeight`) is **below** the tile's elevation,
   - a point of the token's vision polygon (its vertices and edge midpoints, pushed
     5 px outward from the token centre) falls on the tile's mesh
     (`containsCanvasPoint`). If the scene's global light is on, that is the
     line-of-sight polygon, otherwise the field-of-vision polygon.
   If any of these fails, the reveal is removed. Players see the outside of a building
   they are standing next to. When no token is controlled (or the first controlled
   token has no vision) the module skips the update entirely. The tile hint says it "Does not work with
   Lights". The effect is turned off while Levels 3D Preview's 3D sight is active.
2. **Occlusion Link** (`occlusionLinkId` + `occlusionLinkSource`). This hooks into core
   occlusion (`CanvasOcclusionMask._identifyOccludedObjects`). When a tile with
   `occlusionLinkSource: true` is occluded (normally because a token is under it), every
   other tile with the **same** `occlusionLinkId` is occluded too. Use it for a building
   whose roof is made of several tiles. Notes:
   - Only tiles marked as source start the link. A tile that only has the id follows
     the group but never triggers it.
   - The id is matched as an exact, case-sensitive string.
   - Tiles whose elevation is below the bottom of the current canvas level
     (`canvas.level.elevation.bottom`, v14 levels) are skipped, both as source and as
     target.
   - Better Roofs only adds the linked tiles to core's set of occluded objects. How
     they look when occluded comes from each tile's own core occlusion settings
     (`occlusion.mode`, `occlusion.alpha`).
   - The source tile itself must be occluded by core first; Better Roofs does not
     decide that.
   - Occluded tiles also drop their fog reveal (see 1).
3. **Hover Fade setting**. When it is false, the core feature that fades tiles when the
   mouse hovers over them is turned off, for all tiles, for everyone.

## Data model

Flags are stored on **Tile** documents (`Scene.<id>.Tile.<id>`), namespace `betterroofs`:

| Path | Type | Meaning |
|---|---|---|
| `flags.betterroofs.brMode` | boolean (legacy: number) | Reveals Fog of War. The current UI saves `true`/`false`. Older worlds may hold numbers: the config form shows `1` and `3` as checked, and the renderer treats any truthy value except `0` as on (so a legacy `2` still counts as on but shows unchecked; saving the form turns it into `false`). |
| `flags.betterroofs.occlusionLinkId` | string | Group id, any text. `""` or missing means no link. |
| `flags.betterroofs.occlusionLinkSource` | boolean | This tile starts the occlusion for its group. |

Nothing else is stored (there are no scene, actor or user flags).

## Settings

| Key | Scope | Type | Default | Effect |
|---|---|---|---|---|
| `hoverFade` | world | Boolean | `true` | `false` forces core hover-fade off on every tile (it is AND-ed into each tile mesh's `hoverFade` on every tile refresh). On change the module refreshes all tiles; if a change does not show, have the GM reload. |

Read the current value with `get-settings {"module":"betterroofs"}`; do not assume it.

## Inspect

- Check that the module is installed and active: `list-modules {"activeOnly": true}` (look for `betterroofs`, and for `lib-wrapper`).
- Find flagged tiles on the current scene:
  `list-placeables {"type":"tiles","flag":"betterroofs"}`. Add `"scene":"<scene id or name>"` for another scene.
  To list every tile, flagged or not, leave out `flag`.
- Read one tile's settings:
  `get-document-raw {"uuid":"Scene.abc.Tile.xyz","path":"flags.betterroofs"}`.
- To see why a roof does not fade, also read `get-document-raw {"uuid":"...","path":"occlusion"}`
  and `"path":"elevation"` (core occlusion and elevation).
- To group a building, list its tiles and compare the `occlusionLinkId` values. Every
  member needs the exact same string, and at least one member needs
  `occlusionLinkSource: true`.

## Change (all [approval])

Turn on fog reveal for a roof:
```
update-document {"uuid":"Scene.abc.Tile.xyz",
  "changes":{"flags.betterroofs.brMode": true},
  "reason":"Better Roofs: show this roof through fog of war"}
```
Link several roof tiles so they fade together. Do one update per tile and use the same id:
```
update-document {"uuid":"Scene.abc.Tile.t1",
  "changes":{"flags.betterroofs.occlusionLinkId":"tavern","flags.betterroofs.occlusionLinkSource":true},
  "reason":"Better Roofs: tavern roof group (source)"}
update-document {"uuid":"Scene.abc.Tile.t2",
  "changes":{"flags.betterroofs.occlusionLinkId":"tavern","flags.betterroofs.occlusionLinkSource":true},
  "reason":"Better Roofs: tavern roof group"}
```
Set `occlusionLinkSource: true` on every tile a token can stand under. If only one tile
is the source, the group fades only when a token is under that tile.

Remove Better Roofs data from a tile: `{"flags.betterroofs.-=occlusionLinkId": null}`, or
remove the whole namespace with `{"flags.-=betterroofs": null}`.

Turn off hover fade:
```
set-setting {"module":"betterroofs","key":"hoverFade","value":false,
  "reason":"Better Roofs: stop roofs fading on mouse hover"}
```

The module redraws its list of roofs about 1 s after any tile is created, updated or
deleted, so flag changes take effect without a reload.

## Module commands

None. The module has no API: only internal classes and the hook
`Hooks.callAll("betterRoofsReady")`. Document updates cover everything it stores.

## Pitfalls

- If a linked roof does not fade, check its core occlusion settings (Tile Config, or
  `get-document-raw` path `occlusion`). Read the data before changing it; do not
  guess the v14 field shape.
- The fog reveal only works when the tile's elevation is strictly above the token's
  (`losHeight` or elevation). A tile at the same elevation as the token (e.g. both 0)
  is never revealed.
- The reveal follows the first controlled token only. The GM has to select a token
  with vision to test it.
- To test as a player, say the GM must control a player token. You cannot view the
  canvas.
- In the Tile Config the module's fields are in a "Better Roofs" fieldset placed after
  the occlusion alpha field. Better Roofs has no settings menu beyond Hover Fade.
- The README only links the online wiki (api.theripper93.com/modulewiki/betterroofs/free).
  This skill is based on the source code alone.
- `buildEdgeWalls`, `makeCircle` and `bringLosCloser` exist in the helpers but nothing
  calls them. Do not describe them as features.

Source: https://github.com/theripper93/Better-Roofs at tag 4.0.2 (commit 83867b4d5b34711e7bec52d91946b1f1f170dbb9).
