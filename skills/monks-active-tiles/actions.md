# MATT 14.01 action catalogue

Each entry in `flags.monks-active-tiles.actions` has the shape `{"action": "<id>", "data": {...}, "id": "<16 chars>"}`.
Keys are listed as `key` (type, default): meaning. Types:
- `entity`: an entity object (format below)
- `location`: a location object (format below)
- `for`: a user selector (values below)
- `bool`: a checkbox
- `text`: free text, run through the value syntax in flow-and-values.md

Markers:
- **[GM]** = `requiresGM`: skipped when a player client runs the tile.
- **[batch]** = batched (see flow-and-values.md).

The "targets" list says which special entity ids the picker offers. A UUID can always be used too.

## Shared formats

**Entity** `{"id": "...", "name": "label for the UI"}`. Values for `id`:
- `tile`: This Tile
- `token`: the triggering token(s). On Change Scene it means the triggering token's scene.
- `within`: tokens inside the tile. With `useTriggerPt`, a token that is still moving counts by its trigger point.
- `players`: the tokens on the tile's scene whose actor has a player owner. Actor types `npc`, `familiar`, `hazard` and `loot` are excluded. For Create Token, the non-GM users' assigned characters are used instead. Only there does appending `active` (`playersactive`) limit it to logged-in users.
- `users`: user documents, all users. Append `active` to limit it to logged-in users.
- `previous` / `current`: the current action collection (`value.<collection>`). This is also what an empty id means.
- `controlled`: the running client's controlled tokens. For Playlist it means currently playing sounds.
- `scene`: the active scene
- `tagger:<tag>` with `match` (`any` | `all` | `exact`) and `scene` (`_active` | `_all` | sceneId): needs the Tagger module. The tag accepts handlebars.
- one or more UUIDs, comma-separated: `Scene.s.Token.t`, `Actor.a`, `Macro.m`, `Compendium.pf2e.....`

**Location** is one of:
- `{"id": "<Tile or Scene UUID>"}`: the center of that tile, or that scene
- `{"x": 1200, "y": 800, "sceneId": "<id>"}`: `x`/`y` accept handlebars and relative values (`+ 100`)
- `{"id": "token"}`: the trigger point
- `{"id": "previous"}`: the collection's `location`
- `{"id": "origin"}`: the token's original destination, after Stop Token Movement
- `{"id": "players"}`
- `{"id": "tile"}`
- `{"id": "tagger:<tag>"}`

**`for` / `showto` user selectors:**
- `everyone`: active users
- `players`: active non-GM users
- `gm`: all GM users
- `trigger`: the triggering user
- `token`: active non-GM owners of the triggering tokens
- `owner`: active non-GM owners of the current collection's tokens
- `previous`: the users in `value.users`
- a user id, or an array or comma list of user ids

**`rollmode`:** `roll` | `gmroll` | `blindroll` | `selfroll`

**`collection`** (where an action offers it): which part of the current collection to use. Options include `actors`, `drawings`, `items`, `journal`, `lights`, `macros`, `playlists`, `scene`, `sounds`, `tiles`, `tokens`, `users` and `walls`. Each action lists which of them it takes.

## Actions group

| id | UI name | data keys |
|---|---|---|
| `pause` | Pause Game | `pause` (`pause`\|`unpause`\|`toggle`). The remaining actions keep running. |
| `delay` | Delay Actions | `delay` (text, required): seconds. `5,10,15` picks one at random; `5-15` picks a random time in that range; dice like `1d4` work. Pauses the list. |
| `movement` | Stop Token Movement | `snap` (bool). Returns `stopmovement`. Only meaningful for `enter`/`exit` triggers. |
| `pancanvas` | Pan Canvas | `location` (location; targets token, players, previous, tagger), `animate` (bool), `duration` (number s, 1), `panfor` (for, `trigger`) |
| `ping` | Ping | `location`, `style` (a key of `CONFIG.Canvas.pings.types`), `pingfrom` (for, `trigger`) |
| `teleport` | Teleport | `entity` (tokens; token, within, players, previous, tagger), `location` (Tile/Scene or x,y; tile, previous, tagger), `position` (`random`\|`center`\|`relative`), `remotesnap` (bool), `animatepan` (bool), `triggerremote` (bool, false): fire the destination tile, `deletesource` (bool): remove the token from the old scene, `preservesettings` (bool), `avoidtokens` (bool), `colour` (wash color) |
| `movetoken` | Move | `entity` (tile, token, within, players, previous, tagger), `location` (incl. `origin`), `position` (`random`\|`center`\|`relative`), `snap` (bool, true), `duration` (number s, blank), `speed` (number, 6; ignored if `duration` is set), `trigger` (bool): let the move fire tiles along its path |
| `rotation` | Rotation | `entity`, `rotation` (text, required; `+ 45` is relative), `duration` (number, 5) |
| `showhide` | Show/Hide **[GM][batch]** | `entity` (tile, token, within, players, previous, tagger), `collection` (`drawings`\|`tiles`\|`tokens`), `hidden` (`show`\|`hide`\|`toggle`, `hide`), `fade` (number s, 0) |
| `create` | Create Token | `entity` (Actor, JournalEntry/encounter, or Note; token, players, previous), `collection` (`actors`\|`journal`), `location`, `position` (`random`\|`center`), `activetoken` (bool, true), `snap` (bool, true), `invisible` (bool), `avoidtokens` (bool) |
| `createjournal` | Create Journal Note | `entity` (JournalEntry; previous), `location`, `icon` (path, `icons/svg/book.svg`), `snap` (bool, true) |
| `activate` | Activate/Deactivate **[GM][batch]** | `entity` (default `tile`; tile, within, previous, tagger), `collection` (`lights`\|`sounds`\|`tiles`), `activate` (`deactivate`\|`activate`\|`toggle`\|`previous`, default `deactivate`) |
| `alter` | Alter **[GM][batch]** | `entity`, `collection` (`actors drawings items journal macros playlists scene tiles tokens walls`), `attribute` (text, required), `value` (text), `chatMessage` (bool): post the rolls, `rollmode`. The attribute is looked up on the token, then the actor, then with `system.` prefixed. If it resolves to an object with `.value`, `.value` is used. |
| `tempimage` | Temporary Tile Image | `entity` (tile; tile, previous, tagger), `img` (path; blank removes it), `showto` (for, `trigger`). Any tile update clears it. |
| `hurtheal` | Hurt/Heal **[batch]** | `entity` (tokens), `value` (text, required): `-10` hurts, `10` or `+10` heals, `-[[1d6]]` rolls. `chatMessage` (bool), `rollmode`, `showdice` (bool, true). On pf2e it calls `actor.applyDamage({damage, token})` right away, with a plain number and no damage type. (The [batch] flag only means it doesn't flush earlier batched changes.) Plain dice text like `-1d6` is rolled only when `rollmode` is set; `-[[1d6]]` always rolls. |
| `playsound` | Play Sound File | `audiofile` (path, required), `audiofor` (for, `trigger`), `volume` (0–1, 1.0), `loop` (bool), `fade` (s, 0.25), `scenerestrict` (bool): only for users viewing the tile's scene, `prevent` (bool): don't restart while this action's sound is still playing, `delay` (bool): pause the list until the sound ends, `playlist` (bool, true) |
| `playlist` | Playlist | `entity` (Playlist or PlaylistSound; previous, controlled), `play` (`play`\|`pause`\|`stop`\|`next`\|`prev`), `volume`, `loop` (bool) |
| `stopsound` | Stop Sound | `audiotype` (`all`\|`tile`), `entity` (tile; tile, tagger), `audiofor` (for), `fade` (0.25) |
| `showimage` | Show Image | `imagefile` (path, required), `caption`, `showfor` (for) |
| `changedoor` | Change Wall/Door **[batch]** | `entity` (Wall; previous, tagger), `type` (`nothing`\|`toggle`\|key of `CONST.WALL_DOOR_TYPES`: `NONE` `DOOR` `SECRET`), `state` (`nothing`\|`toggle`\|`CLOSED` `OPEN` `LOCKED`; legacy `open` `closed` `lock` also work), `movement` (`nothing`\|`toggle`\|key of `CONST.WALL_MOVEMENT_TYPES`), `light` / `sight` / `sound` (`nothing`\|`toggle`\|key of `CONST.EDGE_SENSE_TYPES`). The toggle for `state` cycles closed→open, open→closed, locked→open. **Always write all six keys**: a missing key is not treated as `nothing`. Changes made by this action do not fire door triggers. |
| `notification` | Send Notification | `text` (required, handlebars), `type` (`info`\|`warning`\|`error`), `showto` (for, `trigger`) |
| `chatmessage` | Chat Message | `flavor`, `text` (multiline, required; handlebars; pf2e `@Check[...]`/`@Damage[...]`/`@UUID[...]` enrich normally), `entity` (speaker token; token, previous, tagger), `incharacter` (bool), `chatbubble` (`"true"` message+bubble \| `"false"` message only \| `"bubble"` bubble only), `showto` (for, `everyone`), `language` (Polyglot only) |
| `runmacro` | Run Macro | `entity` (`{"id":"Macro.<id>"}` or `previous` = Current Macro Collection), `args` (text: space-separated, quotes group, handlebars applied, numbers parsed), `runasgm` (`unknown`\|`gm`\|`player`). Only point it at a macro the GM already has, and confirm the macro first with `get-document`. |
| `runcode` | Run Code | `code` (multiline JS): runs on the client executing the tile (normally the GM). Read it to explain a tile, but never write or edit it. |
| `rolltable` | Roll Table | `rolltableid` (entity: RollTable UUID or `previous`), `quantity` (text, `1`; blank = the table's formula), `rollmode`, `chatmessage` (bool, true), `reset` (bool, true): "Reset when all used", `roll` (bool, false): roll dice found inside JSON text results (`{"x":"1d100"}` location results). Results go into `value.results`, plus `location`, `text` and `items` when the result text is JSON or a document. |
| `resetfog` | Reset Fog of War | `showto` (for) |
| `activeeffect` | Active Effect | `entity` (tokens), `effectid` (pf2e: condition slug; others: status id), `addeffect` (`add`\|`remove`\|`toggle`\|`clear`), `altereffect` (pf2e valued conditions: `2` sets, `+ 1` raises, `-1` lowers; reaching 0 removes it). For a valued pf2e condition, `addeffect` add/remove/toggle is ignored and only `altereffect` counts (it must parse as a number, or the token is skipped). `clear` removes all conditions. |
| `playanimation` | Tile Animation **[GM]** | `entity` (tile; tile, tagger), `play` (`start`\|`pause`\|`stop`\|`toggle`\|`reset`), `offset` (number s), `animatefor` (for, `everyone`) |
| `openjournal` | Open a Journal | `entity` (JournalEntry; players, previous), `page` (page id), `subsection` (anchor), `showto` (for, `everyone`), `asimage` (bool), `permission` (`true` check \| `false` ignore \| `LIMITED`\|`OBSERVER`\|`OWNER` to grant), `enhanced` (bool, Monk's Enhanced Journal) |
| `openactor` | Open an Actor Sheet | `entity` (Actor/Token; within, players, previous, tagger), `showto` (for, `everyone`), `permission`, `enhanced` |
| `additem` | Add Item | `entity` (tokens), `item` (entity: Item UUID or `previous`), `quantity` (text, 1; blank = the item's own), `distribute` (`everyone`\|`single`\|`evenall`\|`even`), `useplayer` (bool): the owning player adds it. On pf2e it is added through the sheet's drop handler. |
| `removeitem` | Remove Item | `entity` (tokens), `item` (text: item name), `quantity` (text, 1; `all`). pf2e conditions are removed through `decreaseCondition`. |
| `permissions` | Change Permissions **[GM]** | `entity` (previous, tagger), `page`, `collection` (`actors`\|`journal`\|`notes`\|`scenes`\|`tokens`), `changefor` (for, `everyone`), `permission` (`default`\|`none`\|`limited`\|`observer`\|`owner`) |
| `attack` | Attack | `entity` (targets: tokens), `actor` (entity: Actor/Token UUID that attacks, required), `attack` (`{"id":"<item id>","name":...}`, required), `rollattack` (`"true"` attack \| `"false"` use \| `"chatcard"`), `chatcard` (bool, true; hidden on pf2e), `rollmode`, `fastforward` (bool), `rolldamage` (bool): on pf2e it rolls the strike's damage or critical against AC (crit at AC+10 or a natural 20). Results go into `value.attacks`. |
| `trigger` | Trigger Tile | `entity` (tiles; tile, previous, tagger), `token` (entity for the tokens to pass on, default `previous`), `landing` (text: start at this landing), `return` (bool, true): merge the other tile's resulting `value` back, `allowdisabled` (bool, false). The target runs with method `trigger`. Its `_<method>` auto-landings match the caller's original method. |
| `scene` | Change Scene | `sceneid` (entity: Scene; scene, token, previous), `activate` (bool), `for` (for, `trigger`) |
| `scenebackground` | Scene Background | `sceneid` (entity, default `scene`), `img` (path, required) |
| `addtocombat` | Add to Combat | `entity` (tokens), `addto` (`add`\|`remove`), `start` (bool): start the combat |
| `elevation` | Elevation **[batch]** | `entity` (tokens), `value` (text, required; `+ 5` / `- 5` relative) |
| `resethistory` | Reset Tile Trigger History | `entity` (tile; tile, tagger), `resettype` (`all`\|`token`), `token` (entity) |
| `preloadtileimage` | Preload Tile Images **[GM]** | `entity` (tiles) |
| `tileimage` | Switch Tile Image **[GM]** | `entity` (tiles), `select` (text, `next`: a 1-based index or `first` `last` `next` `previous` `other` `random`; handlebars allowed), `transition` (`none` `fade` `blur` `slide-left/up/right/down/random` `bump-left/up/right/down`), `speed` (s, 1), `loop` (number, 1). Uses the tile's `files`. |
| `delete` | Delete Entities | `entity` (required), `collection` (`drawings`\|`lighting`\|`notes`\|`sounds`\|`tiles`\|`tokens`\|`walls`) |
| `target` | Target | `target` (`add`\|`target` = replace\|`remove`\|`clear`), `entity` (tokens), `for` (for, `token`) |
| `scenelighting` | Scene Lighting | `darkness` (0–1, 1), `speed` (s, 10) |
| `globalvolume` | Global Volume | `volumetype` (`globalPlaylistVolume`\|`globalAmbientVolume`\|`globalInterfaceVolume`), `volume` (0–1), `for` (for) |
| `gametime` | Game Time | `time` (text, required): `14:30` or `14:30:15` sets the time of day; a plain number is minutes; a leading `+`/`-` advances or rewinds. |
| `dialog` | Show Dialog | `dialogtype` (`confirm`\|`alert`\|`custom`), `id`, `title`, `showto` (for, `trigger`), `content` (multiline HTML; handlebars), `file` (path to .html/.hbs; `http…` is fetched), `classes`, `width`, `height`, `yes` / `no` (landing names for confirm), `close` (landing on close), `buttons` (custom: an array of `{name, icon, goto, submit, ...}`). Pauses the list until it is answered. |
| `closedialog` | Close Dialog | `id`, `for` (for, `token`), `trigger` (`none`\|`yes`\|`no`): press that button |
| `scrollingtext` | Scrolling Text | `text` (required), `entity` (token, tile, within, players, previous, tagger), `for` (for, `trigger`), `duration` (s, 5), `anchor` / `direction` (`0` center \| `1` bottom \| `2` top \| `3` left \| `4` right) |
| `preload` | Preload Scene | `entity` (Scene, default `scene`), `for` (for, `trigger`) |
| `append` | Write to Journal **[GM]** | `entity` (JournalEntry; players, previous), `page`, `create` (bool), `createname` (text), `text` (multiline, required), `append` (`append`\|`appendline`\|`prepend`\|`prependline`\|`insert`\|`overwrite`), `position` (number, for insert: an HTML character index), `replace` (number, 0), `language` |
| `setvariable` | Set Active Tiles Variable **[GM]** | `entity` (tiles, default `tile`; tile, previous, tagger), `name` (text, required; `*`/`?` wildcards match existing names), `value` (text; `_null` deletes the variable) |
| `setcurrent` | Set Active Tiles Current Collection **[GM]** | `entity` (required; players, tagger, within, users), `collection`, `action` (`add`\|`remove`\|`replace`\|`clear`), `activeuser` (bool, true), `owners` (bool): use the owners instead |
| `shuffle` | Shuffle Collection **[GM]** | `collection` |
| `url` | Open URL | `url` |
| `runbatch` | Run All Batch Actions | none. Flushes pending batched changes. Group: logic. |

## Filters group

Filters replace the current collection. They don't stop the list on their own (except Distance with `continue`). Follow a filter with Check Entity Count (`exists`).

| id | UI name | data keys |
|---|---|---|
| `distance` | Filter Tokens by Distance | `entity` (tokens), `measure` (`lt` = inside the tile \| `lte` \| `eq` \| `gt`), `distance` (number, 1), `unit` (`sq`\|`px`), `from` (`edge`\|`center`), `continue` (`always`\|`within` = any \| `all`). Stops when the `continue` condition fails. |
| `visibility` | Filter by Visibility | hidden in the UI (`visible:false`). It still runs if present. `entity`, `target`, `continue` |
| `exists` | Check Entity Count | `entity` (use `previous`), `collection`, `count` (compare, `> 0`), `none` (landing on failure; blank = stop). Also re-adds the counted entities to the collection. |
| `triggercount` | Check Tile Trigger Count | `count` (compare, `> 1`) against the total history entries, `unique` (bool): count distinct tokens instead, `none` (landing / blank = stop). Needs `record`. |
| `tokencount` | Filter by Token Trigger Count | `entity`, `count` (compare, `= 1`): keeps the tokens whose own history count matches. Needs `record`. |
| `first` | Position in the List | `entity`, `collection`, `position` (`first`\|`last`\|`random`\|1-based number\|`min`\|`max` by name). Replaces the collection with one entity. |
| `attribute` | Filter by Attributes | `entity` (tile, token, within, players, previous, tagger), `collection` (`actors items journal tiles tokens users walls`), `attribute` (path; the token is tried, then `system.`, then the actor), `value` (compare). Variables: `flags.monks-active-tiles.variables.<Name>` with entity `tile`. pf2e examples: `actor.system.perception.rank` `>= 1`, `actor.system.attributes.hp.value` `<= 0`. |
| `inventory` | Filter by Items in Inventory | `entity`, `item` (name; `*`/`?` wildcards, case-insensitive), `count` (compare; the UI default is `> 0`, but an omitted `count` means `= 1`), `quantity` (dnd5e only). Matched items are not added to the collection: `value.items` is set to `[]`. |
| `condition` | Filter by Condition | `entity`, `effectid` (pf2e condition slug), `hascondition` (`has`\|`hasnot`) |
| `random` | Random Number | `number`: values above 1 are percent; 1 or less is a fraction, so `1` means 100% and `0.5` means 50%. `fail` (landing / blank = stop) |
| `checkvariable` | Check Variable | `entity` (tiles, default `tile`), `type` (`all`\|`any`\|`none`), `name` (required), `value` (compare, required), `fail` (landing / blank = stop) |
| `checkvalue` | Check Value | `name` (a path into `value`, then into the trigger args: `method`, `change`, `darkness`, `time`, `direction.x`/`direction.y`, `event.shiftKey`, `round`, ...), `value` (compare), `fail` |

## Logic group (flow)

| id | UI name | data keys |
|---|---|---|
| `anchor` | Landing | `tag` (name, required), `stop` (bool, **true**): end a thread that falls into it |
| `goto` | Jump to Landing | `tag` (landing; handlebars), `limit` (text; dice are rolled when `rollmode` is set): the action may run `limit` times per run. On the `limit`-th time it does not jump, so `3` gives 2 jumps. `rollmode` (default `roll`), `resume` (bool): when the limit is reached, continue below instead of stopping. |
| `loop` | Loop Through Entities | `entity` (within, players, previous, tagger, users), `collection` (adds `lights`, `sounds`), `tag` (landing run once per entity, with that entity as the collection), `resume` (landing to run after all of them) |
| `checkdata` | Check Data | `attribute` (path **on this tile**), `value` (compare), `fail` (landing, no handlebars). A path the tile lacks (outside `flags`) throws, and the list continues as if the check passed. |
| `playertype` | Redirect Based on Player Type | `gm` (landing), `player` (landing). A blank field stops. Handlebars allowed. |
| `method` | Redirect Based on Method | `method` (trigger id), `goto` (landing). **If the method is NOT `method`**, it jumps to `goto` (or stops if blank). Otherwise it continues. |
| `stop` | Stop Remaining Actions | `entity` (tiles; blank = this tile): stop this tile, or flag other tiles to stop and cancel their delays |

`triggertype` is commented out in 14.01 and is not registered. An old action with that id is skipped.
| `stoptriggers` | Stop Additional Tiles Triggering | none. Returns `stoptriggers`, so lower tiles that were triggered by the same event don't run. |

## Module-integration actions in the 14.01 repo

These only exist when the named module is active. Their `action` id is `<module-id>.<name>`.
- `forien-quest-log.openfql`, `forien-quest-log.openquest`
- `kandashis-fluid-canvas.execute`
- `tagger.execute` (alter tags)
- `confetti.shoot`, `celebrate.shoot`
- `fxmaster.weather`, `fxmaster.clear`
- `party-inventory.open-window`
- `dfreds-convenient-effects.dfreds-add`, `dfreds-convenient-effects.dfreds-filter`

Other modules (for example Monk's TokenBar, whose ids start with `monks-tokenbar.`) register their own actions with `registerTileAction` from the `setupTileActions` hook. Their ids, `data` keys and behavior are **not in this repo**, and this skill does not document them.

To get the shape of an integration action, use one of these, and never guess:
1. `describe-actions` with `{"action":"<id>"}`, if it is installed (see SKILL.md)
2. an existing tile that already uses the action: `get-document-raw` on its `flags.monks-active-tiles.actions`
3. ask the GM to add one such action in the UI, then read it
