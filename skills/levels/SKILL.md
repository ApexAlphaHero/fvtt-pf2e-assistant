---
name: levels
description: Levels (module id "levels", v7.x for Foundry v14) is theripper93's retired multi-floor module, now a migration and compatibility shim for core Foundry v14 Scene Levels. It converts old Levels/Wall Height scene data into core Level documents and keeps one legacy tile option, "Block Sight and Movement". Use when a GM mentions Levels, floors, stairs, elevators, Wall Height, "migrate levels", "merge into level", rangeTop/rangeBottom, or tiles blocking sight between floors, or asks why an old multi-level map broke on v14.
---

# Levels (v7.0.3 on Foundry v14)

## What the module does now

In Foundry v14 multi-floor maps are a **core feature** (Scene Levels). Levels 7.x is
retired: its own floor logic, sight engine, fog handling, token height, template elevation and
Levels layer tools are gone. Many strings for those old features are still in
`lang/en.json` (Advanced Fog, Token LOS Height, Elevation Scale, Hole/Stair drawings, and so on), but
the code is not loaded. Never tell the GM those features exist.

What 7.0.3 actually does:

1. **Migration**: converts v13-era Levels data (scene `flags.levels.sceneLevels`, tile
   `flags.levels.*`, Wall Height `flags.wall-height.top/bottom`, Levels stair or elevator
   drawings) into core `Level` documents and the core `levels` / `level` fields on placeables. A
   dialog opens on GM login while the `migrateOnStartupDialog` setting is on.
2. **Block Sight and Movement** tile checkbox (`flags.levels.blockSightMovement`). The tile's
   opaque pixels block sight and movement rays that pass through the tile's elevation plane
   (it wraps core `Scene#testSurfaceCollision` for `move`/`sight` tests in `any` mode). This
   is a compatibility feature. The module says it will not be fixed if it breaks, and recommends a
   Region with the core **Define Surface** behavior instead.
3. **Legacy region scripts**: `CONFIG.Levels.handlers.RegionHandler.stair/stairUp/stairDown/elevator`,
   called from core *Execute Script* region behaviors. The migration's own drawing step creates
   such regions from Levels stair/elevator drawings, and the same migration run then replaces the
   scripts with the core **Change Level** behavior.
4. **"Merge Into Level"**: a GM-only context-menu entry on a level row in the Scenes sidebar.
   It sets `level` to the target on tokens that were on the source level, adds the target id to the
   `levels` of every other placeable that had the source level, then deletes the source Level. It
   can only be used from the UI and cannot be undone.

The author says these are supported through v14 and unsupported from v15. Steer the GM to
core Levels, Change Level regions and Define Surface regions.

## Data model

### Flags the module itself reads or writes (namespace `levels`)

| Document | Path | Type | Meaning |
|---|---|---|---|
| Tile | `flags.levels.blockSightMovement` | boolean | `true` means the tile blocks sight and movement at its `elevation` |
| Scene | `flags.levels.sceneLevelsMigration` | boolean | `true` after `migrateData` finishes. Further migrations of that scene are skipped unless forced |

Legacy (v13) flags are read only by the migration. It removes `flags.levels` from the tiles,
walls, lights and other non-token, non-region placeables it converts. It does **not** remove the
scene's `flags.levels.sceneLevels`/`backgroundElevation`, the walls' `flags.wall-height`, or
`flags.levels` on tokens and regions. For their meaning and how each one maps to core data, see
[legacy-flags.md](legacy-flags.md).

### Core v14 fields the module writes (seen in its migration code)

- Scene embedded collection `levels` (`Level` documents, UUID `Scene.<id>.Level.<id>`):
  `name`, `elevation.bottom`, `elevation.top`, `background.src`, `visibility.levels` (array of
  level ids visible from this level). Core scenes may contain a default level with id
  `defaultLevel0000`. Migration deletes it after copying its background.
- Tile, Wall, Light, Sound, Region, Drawing, Note and other placeables: `levels`, an array or set of Level ids the
  document belongs to.
- Token: `level`, a single Level id.
- Region behavior `{ "type": "changeLevel" }`: core stairs and elevators.

These are core fields, not module flags. Always confirm their shape on a real document with
`get-document-raw` before you write them.

## Settings

Read current values with `get-settings {"module":"levels"}`. Never assume them.

| Key | Scope | Type | Default | Effect |
|---|---|---|---|---|
| `migrateOnStartupDialog` | world | Boolean | `true` | Opens the migration dialog for GMs at `ready`. Needs a reload. The dialog's "Don't Show Again" button turns it off. |
| `fastForwardMigration` | world | Boolean | `false` | Skips the per-document "no matching level" prompts during migration and uses the default behavior, which generates a level from each document's own bottom and top. The prompts only occur on scenes that have `flags.levels.sceneLevels`. |

No other settings are registered in 7.0.3 (the `migrateOnStartup` string in `lang/en.json` has no
registered setting).

## Inspecting

- `list-modules {"activeOnly": true}`: confirm `levels` (7.x) and its dependency `lib-wrapper`.
  Also note `levels-3d-preview` (3D Canvas). While 3D Canvas is active on a scene, the
  blockSightMovement check is skipped, and migration skips scenes that have 3D Canvas flags.
- Tiles that use the legacy blocker:
  `list-placeables {"type": "tiles", "flag": "levels"}`, then
  `get-document-raw {"uuid": "Scene.X.Tile.Y", "path": "flags.levels"}`.
- Was a scene migrated?
  `get-document-raw {"uuid": "Scene.X", "path": "flags.levels"}`. Look for
  `sceneLevelsMigration: true`. `sceneLevels`/`backgroundElevation` stay on the scene even after a
  successful migration, so their presence alone does not mean the scene is unmigrated. Without
  `sceneLevelsMigration` the scene was never fully migrated (not run, skipped, or it failed partway).
- A scene's core levels: `get-document-raw {"uuid": "Scene.X", "path": "levels"}`. If the result
  is too large it comes back as an outline. Then read a single level with
  `get-document-raw {"uuid": "Scene.X.Level.Y"}`.
- Which levels a placeable is on: `get-document-raw {"uuid": "Scene.X.Wall.Y", "path": "levels"}`.
  For a token use `"path": "level"`.
- Walls with old Wall Height data:
  `list-placeables {"type": "walls", "flag": "wall-height"}`. Migration leaves these flags in
  place, so compare with the scene's `sceneLevelsMigration` flag and the walls' `levels`.
- Leftover Levels drawings (hole, stair, elevator):
  `list-placeables {"type": "drawings", "flag": "levels"}`.
- Legacy script stairs: `list-placeables {"type": "regions"}`, then
  `get-document-raw {"uuid": "Scene.X.Region.Y", "path": "behaviors"}`. Look for
  `type: "executeScript"` with `CONFIG.Levels.handlers.RegionHandler...` in `system.source`.

## Changing things

All of these calls ask the GM for approval. Give a clear `reason`.

### Toggle Block Sight and Movement on a tile

```json
update-document {"uuid": "Scene.X.Tile.Y",
  "changes": {"flags.levels.blockSightMovement": true},
  "reason": "Make this floor tile block sight/movement between levels (Levels compat)"}
```

Use `false`, or `{"flags.levels.-=blockSightMovement": null}`, to turn it off. It only works when:
- the tile's `elevation` is the plane to block. It blocks rays that cross that elevation inside the
  tile's opaque pixels: alpha above 0.99 for sight and above 0.1 for movement;
- the moving or seeing token is at a different elevation, so the ray actually crosses the
  plane. Rays that stay level never hit it.
Before you add this to new content, suggest the core alternative: a Region with **Define Surface**.

### Core stairs: a Change Level region (what the migration builds)

Create the region on the scene. Then set its `levels` to the two Level ids it connects:

```json
create-document {"documentName": "Region", "parent": "Scene.X",
  "data": {"name": "Stairs 0-10", "color": "#fe6c0b",
    "elevation": {"bottom": 0, "top": 9},
    "levels": ["<groundLevelId>", "<upperLevelId>"],
    "shapes": [{"type": "rectangle", "x": 1000, "y": 800, "width": 200, "height": 200, "rotation": 0, "hole": false}],
    "behaviors": [{"type": "changeLevel"}]},
  "reason": "Stair region between ground and first floor (core Change Level)"}
```

Get the Level ids from `get-document-raw {"uuid":"Scene.X","path":"levels"}`. If create fails
on `levels` or the behavior shape, create the region without them and tell the GM to finish the
setup in the Region config. Do **not** create `executeScript` behaviors: that writes code.

### Assign a placeable to levels, or move a token to a level

```json
update-document {"uuid": "Scene.X.Wall.Y", "changes": {"levels": ["<levelId>"]}, "reason": "..."}
update-document {"uuid": "Scene.X.Token.Y", "changes": {"level": "<levelId>"}, "reason": "..."}
```

### Add a level (core)

```json
create-document {"documentName": "Level", "parent": "Scene.X",
  "data": {"name": "First Floor", "elevation": {"bottom": 10, "top": 20}},
  "reason": "Add first floor level"}
```

Core scene level editing is better done in the Scene config. Offer that first.

### Settings

```json
set-setting {"module": "levels", "key": "migrateOnStartupDialog", "value": true,
  "reason": "Show the Levels migration dialog on next GM login (reload required)"}
set-setting {"module": "levels", "key": "fastForwardMigration", "value": true,
  "reason": "Run Levels migration without per-document prompts"}
```

### Running a migration

You cannot run it with the generic tools. Options:
- If the reviewer has installed the `migrate-scene` module command, check with
  `list-module-commands {"module":"levels"}`, then
  `run-module-command {"module":"levels","command":"migrate-scene","args":{"scene":"Scene.X"},"reason":"..."}`.
  While `fastForwardMigration` is off, prompts can appear in the GM's browser and the
  command waits until the GM answers them. Pass `"force": true` only to re-run a scene already
  flagged `sceneLevelsMigration`.
- Otherwise, turn on `migrateOnStartupDialog` and have the GM reload. The dialog offers Migrate All,
  Migrate Scene (the scene being viewed), Migrate All Scenes, Migrate Compendiums and Don't Show Again.
- Always tell the GM to **back up the world first**. Migration deletes Levels rectangle drawings and
  the Execute Script stair/elevator behaviors it recognises, deletes the default level, strips
  `flags.levels` from the placeables it converts (this also erases `blockSightMovement`, see
  Pitfalls), and rewrites `levels`/`level` on every placeable except tiles that had no `flags.levels`.
- The module's own success messages are unreliable: `migrateData` never returns a value, so
  "Migrate All Scenes" / "Migrate Compendiums" always report "No scenes to migrate" even when they
  migrated scenes. Check each scene's `flags.levels.sceneLevelsMigration` instead.

## Pitfalls

- **Core vs module**: questions about floors, level visibility, token level changes and stair
  regions on v14 are about core Foundry. Say so, and answer for the core Scene Levels UI: the Scene
  config and the Region config with Change Level or Define Surface. Levels 7.x adds no layer, HUD or
  toolbar.
- **Migrate All bug (7.0.3)**: `migrateAll()` ends with
  `game.settings.set("levels","migrateOnStartup",false)`, but that setting is not registered in 7.0.3.
  The "Migrate All" button can therefore throw an error *after* scenes and compendiums have been
  migrated. The migration itself has already run, so do not run it again just because of the error.
- **Legacy elevator bug**: `RegionHandler.elevator` in 7.0.3 calls itself again, so a token entering an
  old Execute Script elevator region recurses until the stack overflows and the token is not moved. Fix it by
  migrating the scene (which replaces it with a `changeLevel` behavior on the listed floors), or by
  replacing the behavior with core Change Level in the Region config.
- **Migration erases Block Sight and Movement**: `migrateData` first sets
  `flags.levels.blockSightMovement: true` on tiles with `noCollision: false`, but later deletes the
  whole `flags.levels` object from every tile it assigns to levels, including that new flag.
  After migrating, check the tiles with `get-document-raw` and re-set the flag with
  `update-document` where the GM still wants it (or, better, build a Define Surface region).
- **Migration skips**: scenes with neither `flags.levels.sceneLevels` nor a wall with a non-zero
  `flags.wall-height.top`/`bottom`; scenes with 3D Canvas flags (`enablePlayers`, `auto3d`,
  `object3dSight`); scenes already flagged `sceneLevelsMigration`, unless forced; locked
  compendiums; and drawings that are not rectangles.
- **"Skip scene" is not a clean skip**: by the time a prompt appears, the tile flag update and the
  drawing-to-region conversion for that scene have already been written. The scene is left
  partly migrated and is not flagged `sceneLevelsMigration`.
- **Migration can throw partway**: if no level can be created or found for a scene (for example
  every document is "orphaned"), the code dereferences an undefined background level and throws
  after drawings and tiles were already changed. Inspect the scene before re-running.
- **Merge Into Level** can only be done in the UI and cannot be undone. With the tools you could
  reproduce it by rewriting every document's `level`/`levels` and then deleting the Level, but
  that means many approvals. Prefer the UI.
- **Block Sight and Movement** is checked on each client against that client's rendered tile mesh
  (`tile.mesh?.containsCanvasPoint(point, threshold)`). A tile with no mesh on that client does not block.
  The checkbox appears only for GMs in Tile Config, under the core "levels" field, and is not added
  when the form already has a Patrol module input named `flags.patrol.blockSightMovement`.
- **pf2e**: nothing pf2e-specific in the module.
- `levels` here is the module id and the flag namespace. Core also has a `levels` *field* on
  placeables. Do not confuse `flags.levels.*` with the top-level `levels` property.
- The module's public handle is `game.modules.get("levels").API` (capital `API`) and is the same
  object as `CONFIG.Levels.helpers.migration`. The assistant cannot call it directly.

Source: https://github.com/theripper93/Levels, tag `7.0.3` (commit 6211ec2). The module.json in the repo still says version 4.2.7, but the compatibility field is v14.
