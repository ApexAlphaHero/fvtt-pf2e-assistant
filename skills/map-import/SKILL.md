---
name: map-import
description: Recreate a gridded battle map (a PDF page or image the GM uploaded) as a Foundry scene drawn with Dungeon Draw, with walls, doors, secret doors and stairs. Use when the GM asks to import, convert, trace or rebuild a map, Flip-Mat, PDF map or dungeon image as a scene.
---

# Map import

Turns the shape of a printed map into a plain Dungeon Draw scene. The map's
art is not copied. A script does the detection; your job is to check its
proposal against the picture and fix mistakes. Follow the steps in order.

## The plan (what you edit)

`map-analyze` returns `proposedPlan`. Change it and pass it to `map-build`.

- `rows`: one string per map row, one symbol per square:
  - `.` floor
  - `#` solid (rock, outside the map)
  - `◤` `◥` `◣` `◢` diagonal wall corner; the triangle is the **solid** half
- Edges are written `SQUARE:SIDE`, side = N, E, S or W. `"L12:E"` = east side of L12.
- `walls`: thin walls on edges (black lines between two floor areas).
- `doors`: doors on edges. A double door = two edges.
- `secretDoors`: same, for doors marked with an S.
- `stairs`: `{"area": "H13:H14", "run": "N"}`. `area` = the stair squares,
  `run` = the direction you walk up or down them (N, S, E or W). The step lines
  on the map run **across** that direction.
- Columns: A..Z, then AA, AB... Rows count from 1 at the top.

## Steps

1. **Ask** which page and what scene name, if the GM did not say.
2. **Analyze**: call `map-analyze` with the file and page. Read the `overlay`
   image. Colours: red = solid, yellow = wall, blue = door, orange box = unsure.
3. **Review each area** in `review` (one at a time):
   - call `map-view` with `cells` = that area and `plan` = your current plan;
   - Read the image and compare red areas with the map:
     - stairs, pits, rubble, statues, furniture, water, small pillars = **floor** (`.`);
     - dark rock and the dark area outside rooms = **solid** (`#`);
   - fix the squares in `rows`.
4. **Doors**: for each edge in `doorsToCheck`, look in a close-up. Keep it if
   there is a door (a bar or panel across the opening). Remove it if not.
   Add doors the script missed, especially at corridor ends.
   An "S" drawn on a wall = `secretDoors`.
5. **Stairs**: look for rows of parallel step lines. Make those squares floor
   and add a `stairs` entry for each staircase.
6. **Build**: call `map-build` with the plan. If it reports an error, fix the
   plan and call it again. Read the `preview` image and compare it with the
   overlay. Fix and rebuild until rooms, corridors, doors and stairs match.
7. **Report** to the GM in a few lines: size, number of doors, secret doors and
   stairs, the `pitsOrLedges` areas (not drawn), and anything you were unsure of.
   Ask whether to create the scene.
8. **Create**: when the GM agrees, call `map-create-scene` with the map id, a
   scene name and a one-sentence reason. If it says Dungeon Draw is not
   active, tell the GM to enable it in Manage Modules. Do not try to enable it.

## Rules

- Never guess from the full overlay alone; use `map-view` close-ups.
- Keep every row the same length as the map width (map-build checks).
- Pits and ledges are floor; do not add walls around them.
- Map logos and titles in a corner are solid.
- New scenes use a 150 px grid. A Flip-Mat PDF square is 150 px, so sizes match.
- Walls come from Dungeon Draw. Hand edits to them are lost on the next
  Dungeon Draw change; tell the GM to edit the drawing instead.
- If the map looks rotated wrongly, call `map-analyze` again with `rotate`.
