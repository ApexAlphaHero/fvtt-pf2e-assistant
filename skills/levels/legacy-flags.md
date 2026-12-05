# Levels legacy (v13 era) data and how 7.0.3 migrates it

Only `LevelsMigration.migrateData` reads these flags (except `flags.levels.blockSightMovement`,
which is still live). On v14 they do nothing at runtime. Migration removes `flags.levels` from the
tiles, walls, lights and similar placeables it converts, but leaves the scene's flags, the walls'
`flags.wall-height`, and `flags.levels` on tokens and regions. Use the scene's
`flags.levels.sceneLevelsMigration` to tell whether a scene was migrated.

## Scene

| Path | Shape | Migration use |
|---|---|---|
| `flags.levels.sceneLevels` | array of `[bottom, top, name]` | Becomes the list of existing levels. A non-numeric bottom becomes 0. A non-numeric top becomes bottom + 2 grid distances. A created level whose rounded range matches an entry takes that entry's name. Kept on the scene after migration. |
| `flags.levels.backgroundElevation` | number | Picks the Level that receives the default level's background image |
| `flags.levels.sceneLevelsMigration` | boolean | Written `true` when migration finishes. Blocks re-migration unless `force` is set. |

A scene is treated as a Levels scene if it has a non-empty `sceneLevels` **or** any wall with a
truthy (non-zero) `flags.wall-height.top` or `bottom`.

## Tile

| Path | Shape | Migration use |
|---|---|---|
| `flags.levels.rangeTop` | number or null | Top of the tile's range; the bottom is the tile's `elevation`. With a finite `rangeTop` (and no Strict Range / Show If Above) the tile goes on every level whose bottom is at or above its group's bottom. With `rangeTop` missing or null it goes on the levels whose top is above the background level's bottom (or on all levels if the tile is below the background). `Infinity` makes the tile "orphaned": all levels. |
| `flags.levels.showIfAbove` + `flags.levels.showAboveRange` | boolean + number | Tile is put on levels whose top is above `elevation - showAboveRange` |
| `flags.levels.isBasement` (old label "Strict Range") | boolean | Tile is put only on the levels contained in the range of the level it was grouped into |
| `flags.levels.noCollision` | boolean | `false` means migration sets `flags.levels.blockSightMovement: true` |
| `flags.levels.blockSightMovement` | boolean | Still active at runtime in 7.0.3, but deleted by migration along with the rest of `flags.levels` |

Tiles without any `flags.levels` are ignored by migration. Migration removes `flags.levels`
from every tile it assigns to levels. `blockSightMovement` is written first and then removed with
the rest, so migrated tiles end up without it. Check with `get-document-raw` after migrating and
re-set it if needed.

## Wall (from the retired Wall Height module)

| Path | Migration use |
|---|---|
| `flags.wall-height.bottom` / `flags.wall-height.top` | Read as the wall's range. Walls are put on every level contained in the range of the level they were grouped into. If either value is missing or non-numeric the wall is "orphaned" and placed on **all** levels. The `wall-height` flags are not removed. |

## Other placeables (lights, sounds, notes, tokens and so on)

Range = `elevation` (bottom) to `flags.levels.rangeTop` (top; defaults to bottom).
Lights go on the levels contained in their group's level range. Everything else goes on the levels
whose bottom is at or above their group's bottom. Placeables whose range is non-finite go on all
levels. Tokens get a single `level` (their group's level).

## Regions

Range = the region's own `elevation`. Regions go on every level whose range contains the region's
bottom or top. Regions whose Execute Script behavior calls `RegionHandler.stair`, `stairUp`,
`stairDown` or `elevator` have that behavior deleted, get `behaviors: [{type: "changeLevel"}]`, and
are put on the levels those stairs connect (`stairUp`/`stairDown` also get their elevation changed).

## Drawings (Levels drawing modes)

`flags.levels.drawingMode` on **rectangle** drawings only:

| Value | Old meaning | Migration result |
|---|---|---|
| 1 | Hole | Drawing deleted, nothing created |
| 2 | Stair | Region with Execute Script `RegionHandler.stair`, later replaced by `changeLevel` |
| 21 | Stair (one way, down) | Region with `RegionHandler.stairDown`, later replaced by `changeLevel` |
| 22 | Stair (one way, up) | Region with `RegionHandler.stairUp`, later replaced by `changeLevel` |
| 3 | Elevator | Region with `RegionHandler.elevator`, using `flags.levels.elevatorFloors` (`"elev,name\|elev,name"`), later replaced by `changeLevel` on the listed floors |

Other drawing flags: `flags.levels.rangeTop` (top elevation; the region top becomes rangeTop + 1)
and `drawing.text` (the region name; default "Levels Stair <bottom>-<top>").
A drawing whose bottom or top is not numeric is left alone.

## Range grouping rules (why levels may look odd after migration)

- Documents are grouped by exact `bottom|top`. A group whose range is smaller than 1.5 x the grid
  distance is merged into the smallest group that contains it.
- If a group touches a larger group (same bottom or same top) and its range is between 80% and
  100% of that group's range, it is also merged.
- On scenes with `sceneLevels` and without `fastForwardMigration`, every range not contained in
  an existing `sceneLevels` entry prompts the GM (in that GM's browser): Skip scene / Generate level from document top and bottom / Add to
  `<existing level>`.
- After the levels are created, each Level's `visibility.levels` is set to every level whose bottom is
  at or below its own bottom.
