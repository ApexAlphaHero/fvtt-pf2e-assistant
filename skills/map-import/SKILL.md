---
name: map-import
description: Recreate a gridded battle map (a PDF page or image the GM uploaded) as a Foundry scene drawn with Dungeon Draw, with walls, doors and secret doors. Use when the GM asks to import, convert, trace or rebuild a map, Flip-Mat, PDF map or dungeon image as a scene.
---

# Map import

Turns the shape of a printed map into a plain Dungeon Draw scene. The map's
art is not used: only floor vs. solid, doors and secret doors.

## Tools

- `map-analyze {file, page?}`: file is a path in Foundry's data folder (the
  chat upload gives it). Returns `map` (the id for later calls), the size in
  squares, a text `plan`, the `unsure` squares and an `overlay` image path.
- `map-view {map, cells?, plan?}`: labelled image of the whole map or a block
  of squares (e.g. `K10:P16`), optionally with a plan drawn on it.
- `map-build {map, plan}`: validates the plan, saves the geometry, returns
  counts and a `preview` image path. Changes nothing in Foundry.
- `map-create-scene {map, name, reason}`: creates the scene (GM approves).
- Look at every image path with **Read**.

## Plan format

`rows`: one string per map row, one symbol per square.

| symbol | meaning |
|---|---|
| `.` | floor |
| `#` | solid (rock, outside, inside thick walls) |
| `◤ ◥ ◣ ◢` | square cut along a diagonal; the triangle shows the **solid** half (◣ = solid bottom-left, floor top-right) |

Edges: `"<square>:<N|E|S|W>"`, e.g. `"L12:E"` is the east edge of L12. Columns
are A..Z then AA, AB...; rows count from 1. A door two squares wide is two
edges. `doors`, `secretDoors`, and `walls` (thin walls drawn on square edges,
for maps whose walls are lines between floor squares).

## Steps

1. Ask which page and what scene name, unless the GM said. A Paizo Flip-Mat
   PDF usually has one map per page.
2. `map-analyze`, then Read the overlay. Red = solid in the draft, orange boxes =
   unsure.
3. Decide every unsure square: use `map-view` close-ups (about 8×8 squares
   each) rather than guessing from the full overlay. Treat as **floor**:
   sunken pits, raised daises, rubble, furniture, pillars smaller than a
   square, water, stairs. Treat as **solid**: rock, the dark outside area,
   pillars filling a whole square. Only real 45° wall corners get triangles;
   a triangle at a pit or shadow edge is usually floor.
4. Find doors in close-ups: bars, gaps or door art across a corridor or room
   opening, usually on a square edge. An "S" across a wall is a secret door.
   Record the edge between the floor square and the wall it closes.
5. If the walls are thin lines between floor squares (buildings, temples)
   rather than solid areas, use `walls` edges for them.
6. `map-build` with the corrected plan, Read the preview, and compare it with
   the overlay. Fix and rebuild until it matches.
7. Show the GM the preview path's result in words: size, rooms, door and
   secret-door count, and anything you were unsure of. Offer the text plan if
   they want to correct squares themselves.
8. On the GM's go-ahead, `map-create-scene`. If Dungeon Draw is not active,
   tell the GM to enable it in Manage Modules; do not try to enable it.

## Notes

- Default scene grid is 150 px per square (the GM's standard); a Flip-Mat
  square is 1 inch = 150 px at the PDF's 150 dpi, so the map maps 1:1.
- Walls come from Dungeon Draw. Editing them by hand is lost on the next
  Dungeon Draw change; edit the drawing instead (see the dungeon-draw skill).
- Stairs, statues and features are not drawn. Mention notable ones so the GM
  can add them with Dungeon Draw's tools.
