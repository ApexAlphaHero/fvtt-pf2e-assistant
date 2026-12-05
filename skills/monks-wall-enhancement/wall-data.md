# Core Wall fields that Monk's Wall Enhancement edits

These are core Foundry v14 WallDocument fields, not module flags. Read the current
values with `get-document-raw {"uuid": "Scene.<sid>.Wall.<wid>"}` before you change
anything.

| Field | Values | Notes |
|---|---|---|
| `c` | `[x1, y1, x2, y2]` canvas pixels | Endpoints. Split, join, nudge and swap all edit this field. |
| `dir` | 0 both, 1 left, 2 right (`CONST.WALL_DIRECTIONS`) | Side is relative to the line from (x1,y1) to (x2,y2). On a one-way-door scene, a door's `dir` decides which side may open it. |
| `door` | 0 none, 1 door, 2 secret (`CONST.WALL_DOOR_TYPES`) | Ctrl+right-click (`toggle-secret`) switches between 1 and 2. |
| `ds` | 0 closed, 1 open, 2 locked (`CONST.WALL_DOOR_STATES`) | Close Doors sets 1 -> 0 (no sound). A GM right-click with `toggle-secret` switches between 0 and 2 and does nothing when the door is open. |
| `move`, `sight`, `light`, `sound` | 0 none, 10 limited, 20 normal, 30 proximity, 40 distance (`CONST.WALL_SENSE_TYPES`) | Wall type. The module does not change these, except that a split copies them to the new wall. |
| `threshold` | `{light, sight, sound, attenuation}` | Used by proximity/distance walls. |

Wall tool names the module knows (`MonksWallEnhancement.types`): solid, terrain,
invisible, ethereal, doors, secret, window.

The only flag this module owns is `Scene.flags.monks-wall-enhancement.use-one-way-door`
(boolean).
