---
name: monks-wall-enhancement
description: Monk's Wall Enhancement (monks-wall-enhancement) adds editing tools to Foundry's Walls layer - drag joined wall points together, freehand wall drawing, join nearby points, snap to the nearest wall point, double-click to split a wall, arrow-key nudging, convert drawings to walls, Wall Scene / Close Doors buttons, one-way doors, wall-type hotkeys and clearer wall icons. Use when a GM mentions Monk's Wall Enhancement, one-way doors, freehand walls, joining or splitting walls, walling off a scene, closing all doors, toggling secret doors, or asks to change this module's settings.
---

# Monk's Wall Enhancement (monks-wall-enhancement) v14.01, Foundry v14

Almost everything this module does is client-side canvas editing in the GM's browser
(mouse, keyboard and toolbar buttons on the Walls layer). It has **no public API**, no
macros, no chat output and no socket handlers. It stores **one** flag in the world:
a Scene flag that turns on one-way doors. Most of its features you cannot trigger with
the MCP tools. Explain them to the GM, or do the same edit directly on Wall documents
(see "Doing it with the tools").

## What it does in play

Walls layer toolbar (GM, Walls controls). These buttons come after the core "snap" tool:
- **Drag points together** (`toggledragtogether`, a toggle that is on by default). It
  only appears when the setting `show-drag-points-together` is on. Dragging a wall
  endpoint also moves every other wall endpoint that sat at exactly the same spot.
- **Freehand Draw Wall** (`toggledrawwall`, a toggle). Drag to draw a free line. When
  the mouse is released, the line is simplified into straight segments (tolerance
  setting `simplify-distance`) and one wall is created per segment, using the current
  wall type. Hold Shift to turn off grid snapping.
- **Join Wall Points** (`joinwallpoints`, a button). Among the **selected** walls,
  endpoints within `join-tolerance` pixels of each other are moved to their average
  position. Unselected walls are not touched.
- **Snap To Closest Wall Point** (`snaptowall`, a toggle). When you start or finish
  drawing a new wall, the point snaps to the closest existing wall endpoint within
  `snap-tolerance` pixels, replacing grid snapping. When you drag an existing
  endpoint, it does this only while grid snapping is off (Shift held).
- **Toggle Walls Display** (`togglewalls`, eye icon). Keeps the walls drawn for the GM
  while other layers are active. It is stored in the client setting
  `wallsDisplayToggle`.
- Core "Close Doors" tool: removed from the toolbar when `remove-close-doors` is on.
- `condense-wall-type`: the wall-type buttons are folded into one button with a
  pop-out menu.
- `alter-images`: new icons for the solid, invisible and ethereal wall tools (the
  README calls invisible walls "windows" and ethereal walls "curtains"; in 14.01 only
  the icons change).

Mouse and keyboard on the Walls layer:
- Double-click on a wall's line (not within about 20 px of an endpoint, and within
  7 px of the line) splits it into two walls at that point (`allow-doubleclick`).
- Double right-click on a wall (`swap-wall-direction`). With Ctrl held, it swaps the
  endpoints. Otherwise, if the wall has a direction (`dir` not 0), it flips `dir`
  between 1 and 2; a wall with `dir` 0 gets core's normal double right-click.
- Ctrl+right-click on a door control switches the door between normal and secret.
  A plain right-click switches it between locked and closed (`toggle-secret`). This
  replaces core's right-click handler for door controls.
- Arrow keys move the selected walls by 1 px (`allow-key-movement`). Shift+arrow moves
  only the first endpoint, Ctrl+Shift+arrow only the second. Ctrl+arrow (without
  Shift) still pans the canvas.
- `snap-to-midpoint`: while vertex snapping is forced, points also snap to grid side
  midpoints and centres.
- Hotkeys (Configure Controls, no default keys): Walls, Terrain, Invisible, Ethereal,
  Window, Doors, Secret. Each one picks that wall tool.

Other UI:
- Drawings toolbar: **Convert To Walls** (GM only). It turns every selected drawing
  (rectangle, ellipse, polygon or freehand) into walls of the current wall-palette
  type, then **deletes every selected drawing** (including text drawings, which get
  no walls). Ellipses become a simplified polygon; rectangles are inset by half the
  stroke width.
- Scene Config, Basics tab: a **Use One Way Doors** checkbox (only when
  `allow-one-way-doors` is on). There are also **Wall Scene** (four walls of the
  current palette type around the edges of the scene rectangle) and **Close Doors**
  (sets every open door to closed, with no sound) buttons.
- Scenes directory context menu: **Close All Doors**. It is only shown for the active
  scene.
- Wall Config: a pencil button next to the first field opens "Edit Wall Points", where
  you type x1, y1, x2, y2 by hand.
- Scene resize: the module listens to `preUpdateScene` on GM clients. When an update
  to a scene that has walls changes `width`, `height` or `padding` (to a non-zero
  value), a dialog asks "Adjust walls". If the GM says yes, every wall coordinate is
  rescaled by new width / old width and new height / old height, measured from the
  scene's top-left corner. The scene update itself goes through whatever the GM
  answers. `preUpdateScene` runs only on the client that made the update, so an
  update-document sent through the assistant's bridge opens the dialog in the GM
  browser that runs the bridge. (In 14.01 changes to grid size or background offset
  do not open the dialog, because the check reads them from a flattened object.)

### One-way doors

This needs the setting `allow-one-way-doors` to be on (reload required) **and** the
scene flag `flags.monks-wall-enhancement.use-one-way-door: true`. On such a scene, any
door wall with a direction (`dir` 1 or 2):
- is never dropped from line-of-sight and light polygons because of its direction,
  so it blocks from both sides like a normal door;
- shows its door control (so it can be opened) to a player only if at least one of
  that player's **controlled** tokens (measured at the token centre) is on the side
  that is not `dir`. A player with no controlled token does not see the control. The
  GM skips this side check. Secret doors stay hidden from players as in core. When
  the scene has token vision off, every door control is shown.

If the door opens from the wrong side, flip `dir` (1 <-> 2), or have the GM double
right-click it (needs `swap-wall-direction` on).

## Data model

| Document | Path | Type | Meaning |
|---|---|---|---|
| Scene | `flags.monks-wall-enhancement.use-one-way-door` | boolean (default false) | Turns on one-way doors on this scene. It has no effect unless the world setting `allow-one-way-doors` is on. |

That is the only flag the module reads or writes. Everything else it does is ordinary
core Wall data (`c`, `dir`, `door`, `ds`, `move`/`sight`/`light`/`sound`, `threshold`).
For the field values, see [wall-data.md](wall-data.md).

## Settings

Do not assume values. Read them with `get-settings {"module":"monks-wall-enhancement"}`.
All of them are world scope except `wallsDisplayToggle`, which is client scope and
hidden.

| Key | Type / default | Effect | Reload |
|---|---|---|---|
| `show-drag-points-together` | bool / true | Shows the Drag points together toolbar toggle | toolbar redraw |
| `allow-doubleclick` | bool / true | Double-click splits a wall | no |
| `condense-wall-type` | bool / false | Folds the wall types into one button | yes |
| `alter-images` | bool / true | New icons for the wall tools | no (next toolbar render) |
| `simplify-distance` | number / 25 | Freehand simplification tolerance (larger = fewer segments). It is compared with the squared pixel distance, so 25 means about 5 px | no |
| `snap-tolerance` | number 1-40 / 10 | Pixel radius for Snap To Closest Wall Point | no |
| `join-tolerance` | number 5-40 / 10 | Pixel radius for Join Wall Points | no |
| `toggle-secret` | bool / false | Ctrl+right-click switches secret/normal door; right-click switches locked/closed | yes |
| `remove-close-doors` | bool / true | Removes core's Close Doors tool from the wall toolbar | yes |
| `allow-one-way-doors` | bool / false | Turns on the one-way door feature and the Scene Config checkbox | yes |
| `allow-key-movement` | bool / true | Arrow keys move the selected walls | yes |
| `snap-to-midpoint` | bool / false | Snapping also uses side midpoints and centres | yes |
| `swap-wall-direction` | bool / true | Double right-click flips the direction or endpoints | yes |
| `wallsDisplayToggle` | bool / false (client) | State of the Toggle Walls Display eye button | no |

Every setting marked "yes" takes effect only after every connected client reloads.
Tell the GM to press F5 after you change one. Do not use set-setting on
`wallsDisplayToggle`. It is client scope (it belongs to that browser). Tell the GM to
click the eye button instead.

## Inspecting with the tools

- Check that the module is active: `list-modules {"activeOnly": true}` and look for
  `monks-wall-enhancement`.
- Settings: `get-settings {"module": "monks-wall-enhancement"}`.
- Is one-way mode on for a scene? Get the scene UUID from `world-info` (the current
  scene), then
  `get-document-raw {"uuid": "Scene.<id>", "path": "flags.monks-wall-enhancement"}`.
  If the result is empty or missing, the flag is off.
- Doors on a scene: `list-placeables {"type": "walls", "scene": "<scene id or name>", "limit": 200}`.
  Then read the ones you need with
  `get-document-raw {"uuid": "Scene.<sid>.Wall.<wid>"}` and look at `door`, `ds`,
  `dir` and `c`.

## Doing it with the tools

Every write needs GM approval. Give a clear `reason`.

Turn one-way doors on for a scene. First check that `allow-one-way-doors` is true; if
it is not, set it as shown below and have everyone reload.
```
update-document {"uuid": "Scene.<id>",
  "changes": {"flags.monks-wall-enhancement.use-one-way-door": true},
  "reason": "Enable Monk's Wall Enhancement one-way doors on this scene"}
```
To turn it off, set the value to `false`, or remove the key with
`{"flags.monks-wall-enhancement.-=use-one-way-door": null}`.

Make a door one-way (it must already be a door; `door` 1 or 2):
```
update-document {"uuid": "Scene.<sid>.Wall.<wid>", "changes": {"dir": 1},
  "reason": "Make this door one-way"}
```
Use `dir: 2` for the other side, and `dir: 0` to make it two-way again.

Turn on the world setting:
```
set-setting {"module": "monks-wall-enhancement", "key": "allow-one-way-doors", "value": true,
  "reason": "Enable one-way doors (all clients must reload)"}
```

Switch a door between secret and normal: `update-document` with `{"door": 2}` (secret)
or `{"door": 1}` (normal). Lock or unlock it with `{"ds": 2}` (locked) or
`{"ds": 0}` (closed).

Close all doors (the same as the module's Close Doors button). List the walls, then
send one `update-document {"ds": 0}` for each wall whose `door` is not 0 and whose `ds`
is 1. That is one approval per door, so if there are more than a few, suggest the GM
use **Scene Config > Close Doors** or the Scenes sidebar right-click **Close All
Doors** (active scene only) instead.

Flip wall direction or swap endpoints: `{"dir": 2}`, or
`{"c": [x2, y2, x1, y1]}` with the coordinates you read.

Split a wall at point (px, py) (what double-click does). Update the original with
`{"c": [x1, y1, px, py]}`, then create a copy with the same data and
`c: [px, py, x2, y2]`:
```
create-document {"documentName": "Wall", "parent": "Scene.<sid>",
  "data": {"c": [px, py, x2, y2], "door": 0, "move": 20, "sight": 20, "light": 20, "sound": 20},
  "reason": "Split wall"}
```
Copy every field (sense types, `dir`, `door`, `ds`, `threshold`, `flags`) from the raw
original, not just the defaults shown above.

Wall off a scene: tell the GM to click **Scene Config > Basics > Wall Scene**. It puts
four walls of the GM's current wall-palette type on the edges of the scene rectangle
(the computed `dimensions.sceneX/sceneY/sceneWidth/sceneHeight`, not the padded
canvas). Those computed dimensions are not stored data, so do not try to reproduce
this with create-document.

## What only the module UI can do

You cannot do these through the tools. Tell the GM where to find each one:
- freehand drawing, Join Wall Points, Snap To Closest Wall Point, drag points together
  (Walls toolbar);
- Convert To Walls (Drawings toolbar). It deletes the source drawings;
- the "Adjust walls" prompt on scene resize (it opens in the GM's browser);
- arrow-key nudging, double-click split, double right-click flip, Ctrl+right-click
  secret toggle;
- hotkeys (Game Settings > Configure Controls > Monk's Wall Enhancement).

## Pitfalls

- When you change a walled scene's `width`, `height` or `padding` with
  update-document, the GM's browser opens a confirm dialog that rescales every wall.
  Warn the GM before you do it. The rescale divides the new `width` and `height` in
  the update by the old ones, so if your update does not contain both `width` and
  `height` (for example a padding-only change), tell the GM to answer **No**: the
  missing value makes the wall coordinates invalid.
- One-way doors change door-control visibility depending on which tokens a player
  controls. When a player says "I can't open the door", check `dir` and the scene flag
  first.
- `allow-one-way-doors`, `toggle-secret`, `allow-key-movement`, `snap-to-midpoint` and
  `swap-wall-direction` decide at `init` whether core code is patched;
  `remove-close-doors` and `condense-wall-type` are also registered as
  requires-reload. Changing any of them does nothing until every client reloads.
- When `toggle-secret` is on, it replaces core's right-click on door controls for
  everyone. Players' right-clicks do nothing, and the GM's right-click never acts on
  an open door.
- Convert To Walls, Wall Scene and freehand drawing use the core `wallPalette` setting (the GM's
  currently chosen wall type). You cannot see or set it from here.
- Language strings mention a "Default CTRL" option. In 14.01 it is commented out and
  does not exist. Do not offer it.
- pf2e: nothing in the module is specific to pf2e. Door state and visibility are core
  behaviour.
- v14: the module targets v14 (`compatibility.minimum` 14). It uses libWrapper when
  libWrapper is active, and patches core directly when it is not.

Source: https://github.com/ironmonk108/monks-wall-enhancement, tag 14.01 (commit 8f75679ff4adaa98c727cb68f81532e08ccbb834).
