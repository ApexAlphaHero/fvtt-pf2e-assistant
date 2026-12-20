---
name: scene-from-prompt
description: Create a simple Foundry scene from a description alone (no map file) - rooms joined by hallways, with doors, walls and a floor theme, drawn with Dungeon Draw. Use when the GM asks for a new dungeon, scene, map, rooms or hallways and has not uploaded a map, e.g. "make a scene with 5 rooms connected by hallways, dirt floor".
---

# Scene from a prompt

Builds a plain room-and-hallway map with Dungeon Draw, which then makes the
Foundry walls and doors. It uses the same tools as map import, starting from
`map-generate` instead of a file. Follow the steps in order.

## Steps

1. **Read the request.** Note: number of rooms (or specific rooms), how they
   connect, hallway width, doors or open archways, floor look, scene name. If
   something important is missing, pick a sensible default and say so; ask
   only if you cannot guess (e.g. the GM wants a specific shape you cannot
   tell).
2. **Generate.** Call `map-generate`:
   - "5 rooms connected by hallways" → `{"name": "...", "rooms": 5}`
   - room sizes: `minRoom` / `maxRoom` (squares; one square = 5 ft)
   - wide hallways: `"corridorWidth": 2`; open archways: `"doors": false`
   - a specific layout: `rooms` as a list, `{"at": "B2", "width": 6, "height": 5}`
     per room (top-left square, columns A, B, C… left to right, rows 1, 2, 3…
     top to bottom), plus `connections` as room-number pairs, e.g.
     `[[1,2],[2,3]]`
3. **Look.** Read the `overlay` image: red = solid rock, clear = floor, blue
   lines = doors, yellow = thin walls. Check that it matches the request (room
   count, every room reachable, hallways where asked).
   - Wrong layout? Call `map-generate` again without `seed` for a new one, or
     change the room list.
   - Small changes (a secret door, an extra door, removing one): edit the
     returned `proposedPlan` as in the map-import skill: `doors`,
     `secretDoors`, `walls` are edges like `"F11:S"` (square, then side N, E,
     S or W); `rows` hold `.` floor and `#` solid. Keep every row the same
     length.
4. **Build.** Call `map-build` with the map id and the plan. Read the
   `preview` image.
5. **Report** in a few lines: size in squares, rooms, doors, theme you will
   use. Ask whether to create it.
6. **Create.** Call `map-create-scene` with the map id, scene name, `theme`
   and a one-sentence reason. Theme from the request:
   - dirt / earth / cave floor → `dirt` (rough stone → `cavern`)
   - stone / cobbles → `cobblestone`; tiles → `dungeonSquares`; marble → `marble`
   - wood / planks → `woodPlanks`; grass / outdoors → `grass`; water → `water`
   - plain or printable → `basicBlack`; old-school blue → `moldvayBlue`
   - nothing said → leave `theme` out
   If it says Dungeon Draw is not active, tell the GM to enable it in Manage
   Modules; do not try to enable it.

## Notes

- One square is 5 ft; the scene grid is 150 px.
- This makes the shape only: no furniture, tokens, lights or notes. Offer to add
  those afterwards with the normal tools.
- The GM can reshape it later with Dungeon Draw's own tools; walls follow the
  drawing.
