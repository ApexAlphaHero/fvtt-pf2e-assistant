# Dungeon Draw 5.0.0 data reference

## `flags.dungeon-draw.dungeonState` (JSON string on the JournalEntry)

| key | type | meaning |
|---|---|---|
| `wkt` | string or null | Union of all room floor shapes as WKT (POLYGON / MULTIPOLYGON, holes allowed). Room outline walls come from its rings (simplified with tolerance 10 px). |
| `themeAreas` | `[{points: [[x,y],...], config: {...}}]` | Theme Painter overlays; each carries a full copy of the theme's config. |
| `doors` | `[[x0,y0,x1,y1], ...]` | Doors (wall `door: 1`). |
| `secretDoors` | `[[x0,y0,x1,y1], ...]` | Secret doors (wall `door: 2`). |
| `interiorWalls` | `[[x0,y0,x1,y1], ...]` | Straight interior walls. |
| `interiorWallShapes` | `[[[x,y],...], ...]` | Square/ellipse/polygon interior walls. |
| `invisibleWalls` | `[[x0,y0,x1,y1], ...]` | Invisible walls (`sight: 0, light: 0`). |
| `invisibleWallShapes` | `[[[x,y],...], ...]` | Shaped invisible walls. |
| `stairs` | `[{x1,y1,x2,y2,x3,y3,x4,y4}, ...]` | Stairs trapezoids (drawing only, no walls). |
| `windows` | `[[x0,y0,x1,y1], ...]` | Windows (proximity sight walls, threshold 10, attenuation). |
| `config` | object | Scene drawing config, below. Missing keys are filled from defaults on load. |

Coordinates are canvas pixels including scene padding.

Doors, secret doors, invisible walls and windows split the room outline walls
(outer rings) where they lie on them when walls are built. Adding any of them
in the UI also splits a straight interior wall that contains it; interior walls
drawn later are split around existing doors only.

## `config` keys (defaults from `defaultConfig()`)

| key | default | notes |
|---|---|---|
| `doorColor` | `#000000` | |
| `doorFillColor` | `#ffffff` | |
| `doorFillOpacity` | 1.0 | |
| `doorLineThickness` | 8 | |
| `doorThickness` | 25 | |
| `exteriorShadowColor` | `#000000` | |
| `exteriorShadowThickness` | 20 | also added to the Save to Tile margin |
| `exteriorShadowOpacity` | 0.5 | |
| `floorColor` | `#F2EDDF` | ignored when `floorTexture` set |
| `floorOpacity` | 1.0 | |
| `floorTexture` | `""` | image path |
| `floorTextureRotation` | 0 | degrees |
| `floorTextureScaling` | 1 | |
| `floorTextureTint` | `""` | |
| `interiorShadowColor` | `#000000` | |
| `interiorShadowThickness` | 8 | |
| `interiorShadowOpacity` | 0.5 | |
| `invisibleWallColor` | `#000000` | |
| `invisibleWallFillColor` | `#ffffff` | |
| `invisibleWallLineThickness` | 2 | |
| `invisibleWallFillOpacity` | 1.0 | |
| `invisibleWallThickness` | 6 | |
| `matchBaseWalls` | true | on a theme area: use the base drawing's wall colour/texture/tint/thickness |
| `sceneBackgroundColor` | `#999999` | copied to Scene `backgroundColor` on theme pick / Configure save (GM only) |
| `sceneGridColor` | `#000000` | sent as legacy `gridColor` |
| `sceneGridOpacity` | 0.2 | never sent to the scene (the code sends a missing `sceneGridAlpha`) |
| `secretDoorSColor` | `#ffffff` | colour of the "S" marker |
| `secretDoorStyleGM` | `secret` | `door`, `secret`, `wall` - how GMs see secret doors on the drawing |
| `secretDoorStylePlayer` | `wall` | same choices, for players |
| `stairsColor` | `#000000` | |
| `threeDDoorTexture` | `modules/dungeon-draw/assets/textures/3d_arena-gate-texture.webp` | 3D Canvas only |
| `threeDDoorTextureTint` | `""` | 3D Canvas only |
| `threeDWallTexture` / `threeDWallTextureTint` | `""` | 3D Canvas only |
| `threeDWallSidesTexture` / `threeDWallSidesTextureTint` | `""` | 3D Canvas only |
| `wallColor` | `#000000` | |
| `wallCornerTexture` | `""` | |
| `wallCornerTextureScale` | 1 | |
| `wallTexture` | `""` | |
| `wallTextureDirectional` | false | |
| `wallTileEnabled` | false | tile the wall texture in segments |
| `wallTileLength` | 4 | |
| `wallTileOverlap` | 2 | |
| `WallTextureScaling` | 1 | capital W in the source |
| `wallTextureTint` | `""` | |
| `wallThickness` | 8 | also `wallDepth` for 3D Canvas; Save to Tile margin with `exteriorShadowThickness` |

The Configure form also submits `wallOpacity` and `InvisibleWallTextureScaling`,
and the renderer reads `wallTextureRotation`; these are not in the defaults.
`matchBaseWalls` is not on the Configure form. Theme-painter areas always keep
the base drawing's door colour/fill/opacity/thickness.

## Built-in themes (theme painter key `module.<key>`)

default, arcPavement, basicBlack, cavern, checkerboard, cobblestone, dirt,
dungeonSquares, grass, groovyCarpet, hexagon, marble, metalGrid, metalSquares,
moldvayBlue, neonBlueprint, ruddyPaper, water, woodPlanks, xenomorph.
Custom themes: key `custom.<name>`, stored in the client setting `customThemes`
as `{"<name>": {"name": "<name>", "config": {...}}}`.

## Wall documents created

| drawing element | `door` | other fields |
|---|---|---|
| room outline, interior wall | 0 | defaults |
| door | 1 | |
| secret door | 2 | |
| window | 0 | `sight: PROXIMITY` (CONST.WALL_SENSE_TYPES), `threshold: {light:null, sight:10, sound:null, attenuation:true}` |
| invisible wall | 0 | `light: 0`, `sight: 0` |

All carry `flags.dungeon-draw.dungeonVersion: "1.0"`; plus
`flags.levels-3d-preview` (`joinWall`, `wallDepth`, `wallTexture`, `wallTint`,
`wallSidesTexture`, `wallSidesTint`) when `3DCanvasEnabled`, and
`flags.tagger.tags` when `taggerEnabled`.
