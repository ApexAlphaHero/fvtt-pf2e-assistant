# MATT 14.01: triggers, flow, values

## Trigger methods: who and what gets passed

| `trigger` id (UI) | Fired by | Tokens passed / extra data |
|---|---|---|
| `enter`, `exit` | the token's center path crossing the tile border | the moving token. `pt` is the crossing point. `value.direction.x` = `left`/`right`, `value.direction.y` = `up`/`down` |
| `movement` | a move that starts inside the tile | the moving token |
| `stop` (Stop Within Tile) | a move that ends inside the tile | the moving token |
| `elevation`, `rotation` | an elevation or rotation change while inside the tile | the token |
| `click` `rightclick` `dblclick` `dblrightclick` | a click on the tile | the clicker's controlled tokens. A player with none selected uses their character's tokens. `event` holds the mouse event (`event.shiftKey`, `event.ctrlKey`, `event.altKey`). |
| `hoverin`, `hoverout` | the mouse entering or leaving the tile | the controlled tokens |
| `create` (Token Create) | a token created with its center inside the tile | the new token |
| `combatstart`, `round` | combat updates (GM client; the combat must be started and have a scene) | all combatants' tokens. `round` is available. A tile fires at most one of `round` > `turn` > `combatstart` per update, in that priority, so `round` shadows `combatstart` when combat begins. |
| `turn`, `turnend` | turn changes | the current or ending combatant's token. `turn` is available. `turnend` fires in `preUpdateCombat`, separately from `turn`. |
| `combatend` | combat deleted | all combatants' tokens |
| `ready` (Scene Change) | **each client** that loads the scene | none. It runs once per loading user. |
| `manual` (Manually Activate) | the tile HUD button (GM). It works on any tile, even without `manual` in `trigger` and even when inactive (the run then stops after one action). | the GM's controlled tokens, minus those already triggered if `pertoken` |
| `door` (Door Trigger) | a click on the door icon of a wall that has MATT door flags (API/action state changes don't count) | the clicker's controlled tokens. `value.walls` and `change` = `open`\|`close`\|`lock`\|`unlock`\|`secret`\|`checklock`. `checklock` fires when a locked door is clicked, whatever its flag says. |
| `darkness` (Lighting Change) | the scene darkness being updated | the controlled tokens. `darkness` is 0–1. |
| `lighting` (Lighting Animation) | each step of a darkness transition | none. `darkness` comes as a 2-decimal string. |
| `time` (Time Change) | every world-time update | the controlled tokens. `time` = minutes after midnight (the pf2e world clock on pf2e). |
| (`trigger`) | Trigger Tile action, `@Tile` link, journal | the passed tokens. `method` is `trigger`; auto-landings use the caller's original method. |
| (`region`) | Region "Trigger Tile" behavior without a method mapping | the controlled tokens. `value.region` and `value.regionData` are available. |

Token Create, combat, Scene Change, darkness and Time events run their tiles from the highest `sort` down. In those chains, Stop Additional Tiles Triggering (`stoptriggers`) ends the chain for the tiles still waiting. Movement triggers are sorted by the distance from the token to the trigger point first, then by method (elevation, rotation, movement, exit, enter, stop), then by highest `sort`. Time, darkness and lighting triggers only see tiles on the scene the client is viewing.

## The run context

- **Per run:** `tile`, `tokens`, `userId`, `method`, `pt`, `darkness`, `time`, `change`, `event`, `values` (an array of every action's result), and `value`.
- **`value` (the current collection):** it starts as `{tokens}` and accumulates whatever actions return. Common keys: `tokens`, `tiles`, `actors`, `items`, `journal`, `walls`, `drawings`, `lights`, `sounds`, `scenes`, `macros`, `rolltables`, `playlists`, `users`, `results`, `location`, `attacks`, `direction`, `loop`.
- **How actions use it:** an action's entity `previous` reads `value[<collection>]`. Filters overwrite those keys.

## Landings and jumps

- **Landing (`anchor`):** `{tag, stop}`. Names are exact and case-sensitive.
- **Falling through:** a thread that falls into a landing with `stop:true` ends there. A jump to a landing starts at the action *after* it, so `stop` doesn't apply.
- **Single jumps:** a single-target jump (Jump to Landing, `none`/`fail` fields, Redirect by Player Type/Method, a macro returning `{goto:"name"}`) moves the thread. If the landing doesn't exist, the run goes to the landing `_failedlanding` if present, otherwise it stops.
- **Array jumps:** an array of jumps (`{goto:[{tag, entities?}, ...]}`) comes from Loop Through Entities, Redirect Request Results, or macros. Each entry runs as a separate thread with a copy of `value`. If `entities` is given, it replaces the collection for that thread. The current thread stops. Missing landings are skipped, with no `_failedlanding`.
- **Jump limits:** Jump to Landing with `limit` counts how often that action ran, in `value.loop`. When the count reaches `limit` it does not jump; it stops, or continues below if `resume` is set. So `limit: 3` jumps twice.
- **Auto-landings:** when a tile starts with no explicit landing (or the named landing doesn't exist), MATT scans the landings whose tag starts with `_` **in list order** and starts after the first one that matches:
  - `_gm` / `_player`: the triggering user is or is not a GM
  - `_<method>` for any trigger id: `_enter` `_exit` `_movement` `_stop` `_elevation` `_rotation` `_click` `_rightclick` `_dblclick` `_dblrightclick` `_create` `_hoverin` `_hoverout` `_combatstart` `_round` `_turn` `_turnend` `_combatend` `_ready` `_manual` `_door` `_darkness` `_lighting` `_time`
  - `_door<change>`: `_dooropen` `_doorclose` `_doorlock` `_doorunlock` `_doorsecret` `_doorchecklock`
  - `_<User Name>`: the exact user name
  - direction: `_up` `_down` `_left` `_right` `_up-left` `_up-right` `_down-left` `_down-right`
  - `_rotation<deg>` (e.g. `_rotation90`), `_elevation<n>`
  - `_darkness<darkness×100>` (method `darkness` only), `_time<minutes>` (method `time` only)
  - If nothing matches, the run starts at the top.
  - `_trigger` and `_region` are not auto-landings, because those methods aren't in the trigger list. A Trigger Tile action matches `_<method>` against the **calling** tile's method.

## Value syntax (`getValue`)

Every text field first goes through handlebars. Then `[[...]]` inline rolls are evaluated: `[[1d6]]`, `[[/gmroll 2d4]]`, `[[1d20]]{Label}`. A roll posts a chat message when the action's `chatMessage` is on. Then one of the following modes applies.

**Assign mode** (Alter, Set Variable, Elevation, Rotation, x/y):
- `+ 5` / `- 5` (**with a space**): add to or subtract from the current value. For an array value, `+ a, b` adds the listed entries and `- a` removes them.
- `= 10`, `10`, `-10` (no space): set the value. The text after `=` is passed to **JavaScript `eval`**. Write strings as `= "text"`. If eval fails, the raw text is kept. You may read existing expressions to explain them, but write only literals yourself (see SKILL.md).
- `+ 5` on a string value concatenates text (`eval("<old>+ 5")`), so check the current type first.
- `= true` / `= false`: set a boolean. `+ true` / `- true` toggles it.
- For an array property, `= a, b` sets the list.
- Plain dice text containing `d` is rolled only by Hurt/Heal and by Jump to Landing's `limit`, and only when that action's `rollmode` is set. Use `[[1d6]]` everywhere else.
- Numeric results become numbers.

**Compare mode** (`count`, `value` in filters, checks):
- `> 0`, `>= 3`, `!= 2`, `== "Bob"`, `= 5` (a single `=` becomes `==`). A bare value means `== value`.
- MATT builds the string `<current> <your text>` and passes it to `eval`. String currents are wrapped in quotes, so compare strings with quotes: `= "open"`.
- When the current is an array or Set, MATT checks `includes(value)`.
- `% 2 == 0` works.
- A missing variable is `undefined` or `null`, not 0.

**Hurt/Heal** is special: the number is negated and applied as damage. `-10` hurts and `10` heals. `- 10` (with a space) gives the same result, but write it without the space.

**Safety:** these fields execute as JavaScript in the GM's browser. Only write expressions you understand, and never insert chat or player text into them.

## Handlebars

Context in most fields:
- `actor`, `token`: the first triggering token's actor and token document
- `tile`: the tile data object
- `entity`: the entity being processed
- `variable`: the tile's variables
- `user`: the triggering user
- `players`: all users
- `value`: the current collection
- `scene`: the tile's scene
- `canvas`, `method`, `change`, `darkness`, `time`, `pt`, `origin`

Examples:
- `{{token.name}}`, `{{actor.name}}`, `{{user.name}}`, `{{variable.Alarm}}`, `{{method}}`
- `{{value.tokens.[0].name}}`, `{{value.tokens.[0].actor.system.attributes.hp.value}}`, `{{value.round}}`
- `{{{value.results.[0].description}}}`: triple braces keep the HTML

Notes:
- Index arrays as `.[0]`. A handlebars expression can't contain another one.
- Set Variable also exposes `{{timestamp}}`.
- Show Dialog content gets `actor`/`token` as plain objects.

## Variables

- **Storage:** variables are stored per tile in `flags.monks-active-tiles.variables.<Name>`.
- **Writing:** with Set Active Tiles Variable (GM-only), or directly with `update-document`.
- **Reading:** read them with Check Variable, Filter by Attributes (entity `tile`, attribute `flags.monks-active-tiles.variables.<Name>`), or handlebars `{{variable.Name}}`.
- **Deleting:** the value `_null` deletes a variable. A name with `*`/`?` updates every existing variable that matches.
- **Missing variables:** with `+`/`-`, a missing variable starts at 0.

## Batching

- **Which actions batch:** the actions marked [batch] (`alter`, `showhide`, `activate`, `hurtheal`, `changedoor`, `elevation`) don't flush the queue before they run. Most of them queue their document updates. Hurt/Heal on pf2e calls `applyDamage` immediately instead.
- **When the queue runs:** before any non-batch action, before a pause (Delay, Dialog, macro-as-player), on `runbatch`, and at the end of the run.
- **Same-field updates:** two queued updates to the same document field are merged, and the last one wins. Both were computed from the old value, so `+ 100` then `- 100` ends at **old − 100**, not at no change.

## Run Macro / Run Code context

This section is for **reading and explaining** existing tiles. Do not write macro or Run Code bodies yourself.

- **The wrapper:** with `use-core-macro` off, a script macro is wrapped as `async function ({speaker, actor, token, character, tile, method, pt, args, scene, event}={}) { <command> }`.
  - Only those names are in scope.
  - `arguments[0]` also has `user`, `canvas`, `values`, `value`, `variable`, `tokens`, `actionId`, `change` and `original`.
  - **Do not declare `actor`, `token`, `args` etc. with `const`/`let` in the macro.** It is a syntax error ("There was an error in your macro syntax").
- **`args`:** the Args field split on spaces (quotes group words), with numbers parsed.
- **Run As:**
  - `runasgm: "gm"`: runs on the GM client
  - `"player"`: sends the macro to the triggering user's client and pauses the tile until it returns
  - `"unknown"`: if Advanced Macros (or Furnace) is active, the macro's `flags.advanced-macros.runAsGM` decides, and unset means **player**. Otherwise it runs as GM.
  - In every case it runs locally if the triggering user is the one running the tile.
- **Run Code** gets the same wrapper with `this = {command: code}`. Its `arguments[0]` has no `variable`, `original` or `args`. `use-core-macro` does not apply to it.
- **What a macro or Run Code can return** (merged into `value`):
  - `{goto: "landing"}` or `{goto: [{tag, entities?}]}`: jump (see above)
  - `{continue: false}`: stop the thread
  - `{pause: true}`: pause. The macro must resume the tile itself.
  - `{runbatch: true}`: flush the batch
  - `{stopmovement: "snap" | true}`: stop the triggering token's movement. This is what Stop Token Movement returns.
  - `{stoptriggers: true}`
  - `{tokens: [...]}`, etc.: replace the collection

## Hooks (for macro and module authors)

- `preTriggerTile(tile, tile, tokens, action, userId, value)`: returning `false` skips that action.
- `triggerTile(...)`, after each action: returning `false` stops the run.
- `setupTileActions(game.MonksActiveTiles)`: modules register their actions here with `registerTileGroup(namespace, name)` / `registerTileAction(namespace, name, def)`.
