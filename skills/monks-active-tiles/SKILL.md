---
name: monks-active-tiles
description: Monk's Active Tile Triggers (MATT, id "monks-active-tiles") makes Tiles run scripted action lists. A tile fires when a token enters, exits or stops on it, on a click or door change, on combat or time events, from a Region "Trigger Tile" behavior, or from a journal @Tile link. Use when a GM mentions active tiles, MATT, tile triggers, traps that fire on enter, landings, Jump to Landing, tile variables, tile history, Once Per Token, door triggers, "my tile doesn't fire", or asks to build, read or fix a tile's actions.
---

# Monk's Active Tile Triggers (MATT) 14.01

Reference files:
- [actions.md](actions.md): every action type, with its `action` id, `data` keys, value types, defaults and allowed values.
- [flow-and-values.md](flow-and-values.md): trigger methods, landings and auto-landings, value and compare syntax, handlebars, variables, batching, macro context and return values.
- [recipes.md](recipes.md): worked pf2e payloads (a trap tile, a door trigger, a Region behavior, a journal link) and the user's existing tile macro.

## What it does in play

- Every Tile config gets a **Triggers** tab with a Setup section, an Actions list and an Images list. There are also Tile History and Tile Variables windows and a Tile Templates browser (Tiles controls).
- **When a tile fires:** one of its trigger methods (`trigger` array) must happen, or something else must fire it: a Trigger Tile action, a Wall's door trigger, a Region "Trigger Tile" behavior, an `@Tile[...]` journal link, or the GM clicking the tile HUD's manual-trigger button. Movement, click, hover, door, region, combat and scene triggers all require `active: true`. When it fires, MATT runs `actions` top to bottom.
- **Exceptions to `active`:** the HUD manual-trigger button fires any tile, whether or not it is active and whether or not `manual` is in `trigger`. An `@Tile` link without `active:true` does the same. On an inactive tile, though, the run stops after its first action (unless Trigger Tile's `allowdisabled` was used).
- **What the actions see:**
  - the triggering tokens
  - the triggering user
  - the method (`enter`, `click`, `door`, `trigger`, ...)
  - a running "current collection" (`value.tokens`, `value.tiles`, ...), which filters narrow and later actions can target
- **Where it runs:** on the GM client. When a player triggers a tile and a GM is online, the player's client sends the trigger to the GM over a socket. When no GM is online, the player's client runs it only if the setting `allow-player` is on. Actions marked GM-only are then skipped (see actions.md).

## Data model

Everything is in flags under the namespace **`monks-active-tiles`**.

### Tile: `flags.monks-active-tiles`

| Key | Type / values | Meaning |
|---|---|---|
| `active` | bool | Tile Active. If it is `false`, the normal triggers ignore the tile, and a running list stops after its current action (see the exceptions above). |
| `trigger` | **array** of method ids, e.g. `["enter"]` | When. Ids: `enter exit movement stop elevation rotation click rightclick dblclick dblrightclick create hoverin hoverout combatstart round turn turnend combatend ready manual door darkness lighting time`. Legacy `both` expands to enter+exit and `hover` to hoverin+hoverout. The config UI saves an array, so always write an array. |
| `restriction` | `all` \| `player` \| `gm` | Which tokens can trigger it, by `actor.hasPlayerOwner`. Checked only for movement and Token Create triggers. |
| `controlled` | `all` \| `player` \| `gm` | Which user (GM or player) has to be the one moving or clicking. |
| `record` | bool | Tile History. The GM client records `{who, how, when}` per token in `history`. Needed by `pertoken`, `minrequired`, Check Tile Trigger Count and Filter by Token Trigger Count. |
| `pertoken` | bool | Once Per Token. Tokens that are already in `history` are filtered out. |
| `minrequired` | number or null | The tile does nothing until the total number of history entries reaches this value. |
| `cooldown` | number (seconds) or null | Real-time cooldown. It is kept in memory on the client that runs the tile and resets on reload. |
| `chance` | number 0–100 | % chance per movement trigger. **`0` blocks movement and Token Create triggers** (`canTrigger` returns false). `null` also fails the movement roll. Click, door, region and manual triggers ignore `chance`. New tiles get `100`. |
| `allowpaused` | bool | Players may trigger it while paused. This only matters when the setting `prevent-when-paused` is on. |
| `usealpha` | bool | Use the image's opaque pixels as the trigger area instead of the tile rectangle. |
| `pointer` | bool | Hover pointer cursor. |
| `vision` | bool | The token must be able to see the tile. This is checked **only for click and hover triggers**. It is skipped for the GM and on scenes without token vision. New tiles get `true`. |
| `actions` | array of `{action, data, id}` | The action list. `action` is the type id (actions.md). `data` holds that type's fields. `id` is 16 random alphanumerics. |
| `files` | array of `{id, name, selected}` | Images list. `name` is a path or wildcard, used by Switch Tile Image. |
| `fileindex` | number | Current image index, 0-based. |
| `variables` | object `{Name: value}` | Tile variables, written by Set Active Tiles Variable. |
| `history` | object `{<tokenId or "_blank">: {tokenid, triggered:[{id, who, how, when}]}}` | Written by MATT. Do not hand-edit entries. Delete the whole key to reset it. |
| `continue`, `allowdisabled` | bool | Transient flags written by Stop Remaining Actions. Leave them alone. |

A token's `flags.monks-active-tiles.triggerPt` and `teleporting` are transient flags that MATT sets itself.

### Wall (door trigger): `flags.monks-active-tiles`

| Key | Values |
|---|---|
| `entity` | `{id: "<Tile UUID>", name}`, `{id: "within"}` (tiles under the wall that have the `door` trigger), or `{id: "tagger:<tag>", match, scene}`. The UI may store it as a JSON string. MATT parses both. |
| `open` `close` `lock` `unlock` `secret` `checklock` | bool. These say which door changes fire the tile. The fired tile runs with method `door` and `change` set to the change name. In 14.01, `checklock` fires whenever a locked door is clicked and the wall has an `entity`, **even if the `checklock` flag is off**. |

These keys only work when the setting `allow-door` is on. The target tile does not need `door` in its own `trigger` unless `entity` is `within`.
- **What fires a door trigger:** only a click on the door icon on the canvas (MATT wraps `DoorControl._onMouseDown`). Changing `ds` with `update-document`, or with a Change Door action, does not fire door triggers.

### Region behavior type `monks-active-tiles.triggerTile`

`system: {events: [...], uuid: "<Tile UUID>", usetiletrigger: true}`.
- **`usetiletrigger: true`:** these events pass the matching method to the tile:
  - `tokenEnter` / `tokenMoveIn` → `enter`
  - `tokenExit` / `tokenMoveOut` → `exit`
  - `tokenTurnStart` → `turn`
  - `tokenTurnEnd` → `turnend`
  - `tokenRoundStart` → `round`
  
  Every other event, and every event when `usetiletrigger` is false, passes method `region`.
- **Value data:** `value.region` and `value.regionData` are available to the tile's actions.
- **Pitfall:** the tokens passed to the tile are the **controlled tokens** of the client that handled the event, not necessarily the token that moved.

### Journal / text link

`@Tile[<Tile UUID> landing:<name> active:true]{Label}` renders a clickable link. A click fires the tile with method `trigger` and the clicker's controlled tokens, optionally starting at a landing. `active:true` means "do nothing if the tile is inactive".
- **Parsing:** the props are split on spaces, so a landing name used in a link must not contain spaces.
- **Where it works:** MATT binds the click only in journal sheets, journal page sheets and item sheets. A link posted in a chat message renders but does not fire the tile, so put links in a journal page.
- **Unknown landing:** if the named landing doesn't exist, the run falls back to auto-landings or the top of the list.

## Settings (module `monks-active-tiles`, all world scope)

Read the current values with `get-settings {"module":"monks-active-tiles"}`. Never assume them.

| Key | Default | Effect |
|---|---|---|
| `default-trigger` | `enter` | The trigger that new tiles drawn on the canvas get. |
| `default-restricted` / `default-controlled` | `all` | Defaults for `restriction` / `controlled` on new tiles. |
| `use-core-macro` | false | When on, Run Macro uses core `Macro#execute` (less context). When off, MATT's own executor passes the context described in flow-and-values.md. |
| `allow-player` | true | Lets a player client run tiles when no GM is logged in. |
| `prevent-when-paused` | true | Blocks player-triggered tiles while paused, unless the tile has `allowpaused`. |
| `allow-door` | true | Enables wall door triggers. |
| `allow-door-passthrough` | true | Clicking a door still fires a click tile underneath it. |
| `drop-item` / `drop-scene` / `drop-macro` | true | Dropping an Item / Scene / Macro on the canvas creates a pre-built active tile. MATT forces `drop-item` to false at load if Item Piles is active. |
| `drop-item-size` | 1 | Scale of dropped-item tiles (0.1–1.5). |
| `teleport-wash`, `teleport-colour` | true, `#C0C0C0` | Screen wash during a cross-scene teleport. |
| `show-imageless` | true | Shows tiles that have no image on the token layer, to the GM. |
| `show-help`, `show-landing` | true | Config UI hints and landing highlight. |
| `tile-edit` | false | Allows editing of Tile Templates. |
| `tile-templates`, `tile-template-folders` | [] | Saved templates. Read-only for you: manage them in the Tile Templates window. |
| `fix-*`, `prevent-cycle` | — | Internal migration markers. Never change them. |

## Inspect with the tools

1. Find the active tiles on a scene:
   `list-placeables {"type":"tiles","scene":"<scene id or name>","flag":"monks-active-tiles"}`. To find door-trigger walls, use `{"type":"walls","flag":"monks-active-tiles"}`. For Trigger Tile behaviors, run `list-placeables {"type":"regions","scene":"<sid>"}`, then `get-document-raw {"uuid":"Scene.<sid>.Region.<rid>","path":"behaviors"}` and look for `type: "monks-active-tiles.triggerTile"`.
2. Read the whole config:
   `get-document-raw {"uuid":"Scene.<sid>.Tile.<tid>","path":"flags.monks-active-tiles"}`.
   If the result comes back as an outline, read the parts separately: `path:"flags.monks-active-tiles.actions"`, then `...actions.3` for one action, `...variables`, `...history`.
3. Resolve everything an action points at. For example, `data.entity.id` of `Scene.x.Token.y`, `Macro.z` or `Compendium...` goes through `get-document`. For a macro's code, use `get-document-raw {"uuid":"Macro.<id>","path":"command"}`.
4. To explain a tile to the GM, walk the list in order. Name each action's type (actions.md), its target (an entity id like `token`, `within` or `previous`, see actions.md), the landing structure, and where each thread stops.
5. To check whether a tile ever fired, read `history`. If it is absent or `{}`, the tile has not fired since its history was last reset, or `record` is off.

## Change with the tools

All of these require approval: give a clear `reason`. **Ask the GM to close the tile's config window first.** When it is saved ("Update Tile"), the window writes back its Setup form values (`active`, `trigger`, `chance`, `restriction`, `controlled`, ...), and those overwrite any change you made to them in the meantime.

- **Enable/disable:** `update-document {"uuid":"Scene.s.Tile.t","changes":{"flags.monks-active-tiles.active":false},"reason":"Disarm the pit trap"}`
- **Fix "never fires":** `{"flags.monks-active-tiles.chance":100}`
- **Change trigger methods:** `{"flags.monks-active-tiles.trigger":["enter"]}`. Always send an array.
- **Re-arm (clear history):** `{"flags.monks-active-tiles.-=history":null}`. For one token: `{"flags.monks-active-tiles.history.-=<tokenId>":null}`
- **Set or delete a variable:** `{"flags.monks-active-tiles.variables.Alarm":1}`, or `{"flags.monks-active-tiles.variables.-=Alarm":null}`
- **Edit actions:**
  1. Read the full `actions` array.
  2. Change it.
  3. Write the **whole array** back with `{"flags.monks-active-tiles.actions":[...]}`. Arrays are replaced, never merged.
  
  Keep every existing `id`. Give each new action a fresh 16-character `[A-Za-z0-9]` id that is unique in the list. Copy the `data` shape from actions.md, or from an existing action of the same type. Entity fields are objects such as `{"id":"token","name":"Triggering Token"}`.
- **Change one field of one action:** use the same read–modify–write of the whole array. Never use array-index dot paths such as `actions.4.data.x`. Re-read afterwards to verify.
- **Create a new active tile:** `create-document` with `documentName:"Tile"`, `parent:"Scene.<sid>"`, and the full flag block. See recipes.md. Tiles created through the API do **not** get MATT's defaults. Always include `active`, `trigger`, `chance:100`, `restriction`, `controlled`, `vision` and `actions`.
- **Door trigger on a wall:** `update-document` on `Scene.s.Wall.w` with `{"flags.monks-active-tiles.entity":{"id":"Scene.s.Tile.t","name":"Trap"},"flags.monks-active-tiles.open":true}`
- **Region trigger:** `create-document` with `documentName:"RegionBehavior"` and `parent:"Scene.s.Region.r"` (recipes.md).
- **Settings:** `set-setting {"module":"monks-active-tiles","key":"allow-player","value":false,"reason":"..."}`

After every write, re-read the flags. Then tell the GM which values you inferred and should be checked in the Triggers tab.

**You cannot fire a tile.** No generic tool triggers one. Tell the GM how to fire it instead:
- click the tile HUD's manual-trigger button
- walk a token onto it
- click an `@Tile[...]` link you put in a journal page (recipes.md)
- use a Trigger Tile action from another tile

## Things only the MATT UI (or the GM) can do

- picking an entity or location on the canvas (you must already know the UUID or coordinates)
- the Tile Templates browser (save, load, folders)
- the Tile History window (it removes single entries)
- the Tile Variables window
- dragging actions between tiles
- the Images tab's file browser

Tile Templates live in the hidden setting `tile-templates`. Do not write it.

## Pitfalls (verified in 14.01 source)

- **`chance`:** `chance: 0` (common on tiles imported with adventures) or `chance: null` stops movement triggers. `0` also blocks Token Create. Set it to `100`.
- **Empty action lists:** a tile with an empty `actions` list is skipped by the movement, create, combat and door-`within` triggers.
- **Value fields are JavaScript-evaluated:** in Alter, variables, counts and checks, MATT runs value strings through `eval`. Write only literal numbers, quoted literal strings (`= "Open"`), `true`/`false` and the `+ n` / `- n` forms. Never write function calls or other expressions, and never copy player-supplied or chat text into a value field. Never add or edit `runcode` actions or macro code. If a tile needs code, tell the GM to write it. See flow-and-values.md for the exact syntax:
  - `+ 1` (with a space) increments
  - `-10` (no space) **sets** the value to -10
  - in Hurt/Heal, `-10` hurts and `10` heals
- **Batching:** Alter, Show/Hide, Activate, Hurt/Heal, Change Door and Elevation are batched. Two batched changes to the same field are both computed from the old value, and the last one wins. Put Run All Batch Actions (`runbatch`) or any non-batched action between them.
- **GM-only actions:** Activate, Alter, Show/Hide, Tile Animation, Change Permissions, Switch/Preload Tile Image, Write to Journal, Set Variable, Set Current Collection and Shuffle are silently skipped when a player client runs the tile (no GM online).
- **Auto-landings:** the first `_…` landing in list order that matches wins. Put specific ones (`_dooropen`) above general ones (`_door`).
- **Landing "stop":** a landing's `stop` (Stop When Reached) only ends a thread that falls into it from above. A jump into a landing starts after it.
- **Combat triggers:** these run only on the GM client, for a started combat that is linked to a scene. On each combat update a tile fires **at most one** of `round`, `turn` and `combatstart`, checked in that order. A tile that has both `round` and `combatstart` therefore fires `round` when combat starts, never `combatstart`. `turnend` fires separately, before the update. Give a tile only one of round/turn/combatstart.
- **pf2e, Player Tokens:** `players` ("Player Tokens") excludes actors of type `npc`, `familiar`, `hazard` and `loot`, even when a player owns them.
- **pf2e, Hurt/Heal:** this calls `actor.applyDamage({damage, token})` with a plain number. There is no damage type, so resistances and weaknesses don't apply. For typed damage, post a `@Damage[...]` chat card (Chat Message), or use the Attack action.
- **pf2e, conditions:** Active Effect / Filter by Condition take a pf2e condition **slug** (`frightened`, `prone`). For valued conditions, `altereffect` is `"2"` (set), `"+ 1"` (raise) or `"-1"` (lower; reaching 0 removes it).
- **pf2e, time:** the time trigger and `{{time}}` use minutes after midnight on the pf2e world clock. MATT offsets by `worldClock.worldCreatedOn`.
- **Check Data (`checkdata`):** it reads attributes of **This Tile** only. A path the tile lacks (other than `flags...`) throws a ReferenceError inside the action. The error is logged and the list **continues with the next action**, so the check acts as if it passed. Use Filter by Attributes for token or actor data.
- **Change Door written by you:** include all six keys (`type`, `state`, `movement`, `light`, `sight`, `sound`), with `"nothing"` for the ones you don't want to change. A missing key is not treated as "nothing".
- **Filter by Items in Inventory:** `quantity` only works on dnd5e. Matched items are not added to the collection.
- **Show Dialog:** a `file` that starts with `http` is fetched from the network.
- **Copied tiles:** copying or duplicating a tile gives it a new id. Actions in other tiles, walls, regions and journal links that point at the old UUID break. Re-point them.
- **Levels module:** if Levels is active, a token must be in the tile's elevation range for movement and create triggers.
- **Debugging:** `CONFIG.debug.tiletriggers = true` (in the browser console) makes MATT draw debug outlines for its trigger checks. Only the GM can set it, and only if they choose to; never ask them to paste code you wrote.

## Debug "the tile doesn't fire" (checklist)

1. Run `get-document-raw ...flags.monks-active-tiles` and check:
   - `active` is true
   - `trigger` is an array containing the expected method
   - `actions` is not empty
   - `chance` is 100
   - `restriction` / `controlled` fit who is moving
   - `pertoken` plus a token already in `history` (blocks it)
   - `minrequired` is above the current history count
   - `cooldown` is set
2. Run `get-settings` and check `prevent-when-paused` (with `world-info` for the paused state), `allow-door` (for doors) and `allow-player` (if no GM is online).
3. For enter, exit and stop: the token's **center** path must cross the tile's border. A crossing point that sits exactly on the token's start position is ignored. `usealpha` shrinks the area to the opaque pixels.
4. For clicks: the tokens are the clicker's controlled tokens (for a player with none selected, their character's tokens). `vision` needs one of those to see the tile. The setting `allow-door-passthrough` controls whether clicking a door on top still reaches a click tile underneath.
5. For doors: check that the wall's `entity` resolves, and that the door icon was actually clicked. State changes made through the API do not fire door triggers.
6. Missing `history` means it never fired (when `record` is on). If `history` exists but nothing visible happened, walk the action list for an early `exists`, filter or landing stop.

## Module commands

One read-only command is proposed: `describe-actions`. It reads MATT's live action registry (`game.MonksActiveTiles.triggerActions`). That registry includes actions that other modules add through the `setupTileActions` hook, such as `monks-tokenbar.*`. Run `list-module-commands {"module":"monks-active-tiles"}` to see whether it is installed.
- `run-module-command {"module":"monks-active-tiles","command":"describe-actions","reason":"List MATT action types"}` lists every action id.
- Add `"args":{"action":"monks-tokenbar.requestroll"}` to get one action's field ids, types, defaults and static value lists.

Use it before writing any action type that isn't in actions.md. If it isn't installed, copy the `data` shape from an existing tile that uses that action (`get-document-raw`), or ask the GM to add one action in the UI and then read it. Never invent the keys.

Source: https://github.com/ironmonk108/monks-active-tiles, tag `14.01` (commit 024e4be657baca308c4689e1d3424c75bd641c2e). Setting keys were confirmed against a live world.
