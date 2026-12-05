---
name: monks-tokenbar
description: Monk's TokenBar (module id monks-tokenbar) adds a bar of party tokens with group Request Roll / Contested Roll chat cards, movement locking (Free / No Movement / Combat Turn), Assign XP after encounters, and loot transfer. Use when the GM mentions the token bar, tokenbar, Monk's TokenBar, request a roll / group save / secret perception check from the party, contested roll, lock or unlock token movement, combat-turn movement, a token missing from the bar, tokenbar stats, assign XP, or reading the results of a request-roll chat card.
---

# Monk's TokenBar (monks-tokenbar 14.01)

Flag namespace and setting namespace: `monks-tokenbar`. The module is GM-centric:
the bar, its dialogs and its chat cards run in the GM's browser. You cannot click
the bar; you read and write its stored data, and use the module commands below for
the request-roll and movement workflows.

## What it does in play

- **Token bar**: a floating bar of the party's tokens on the current scene. A token is
  shown when it has an actor, the viewer can see it (`minimum-ownership`), and
  either (actor has a player owner AND token disposition is Friendly (1) AND its
  `include` flag is not `exclude`) OR its `include` flag is `include`. Multilevel-tokens
  clones are skipped. With pf2e `use-party` on, the bar shows the members of
  `game.actors.party` instead (actor-only entries when they have no token on the scene).
  `include-actor` adds each user's assigned character even without a token.
- Each entry shows "stats" (pf2e default: AC `attributes.ac.value` and
  `perception.value + 10`) and optionally resource bars.
- Bar buttons (GM): Free Movement, No Movement, Combat Turn (if `show-movement`),
  Request Roll, Contested Roll, Assign XP. Right-click an entry: Private Message,
  Exclude Token, Edit Character, Edit Token, Edit Stats, Add Hero Point (pf2e,
  characters only, max 3, posts a public chat line), Disable Panning (if
  `show-disable-panning-option`), Target Token, Free/No/Combat movement for that token.
- Click an entry = select + pan to the token; Ctrl-click = toggle target;
  double-click = open sheet or open the Request Roll dialog (`dblclick-action`).
  Alt-click while global movement is "none" = "dungeon mode": that one token gets
  free movement and every other token's free override is removed.
- **Request Roll** (Alt+R; Alt+Shift+R opens it in self-roll mode): a chat card asking
  the listed tokens to roll. Players click their own row to roll; the GM can roll
  for anyone or "roll all". With a DC, each row gets pass/fail (pf2e: four degrees;
  AdjustDegreeOfSuccess rule elements on the base actor whose `selector` equals the
  request key are applied). Ctrl-click several requests in the dialog = the player
  picks one of them.
- **Contested Roll**: two tokens each roll their own check; the card marks won/failed/tied.
- **Roll modes**: `roll` public; `gmroll` players see who is involved but only their
  own result; `blindroll` players see they are involved but no result; `selfroll`
  hidden from players, the GM rolls.
- Chat card right-click: Reroll with Hero Point (pf2e characters with hero points),
  reroll and keep new/worst/best.
- **Movement limits** (global or per token): `free`, `none`, `combat` (only the
  current combatant's token may move). Applies to non-GM users only: dragging is
  blocked and x/y is stripped from their token updates. GM moves are never blocked.
- **After combat** (GM, when a started combat is deleted): Assign XP dialog opens
  (`show-xp-dialog`; pf2e XP via `game.pf2e.gm.calculateXP` from party level and
  NPC/hazard levels) and the Lootables dialog opens if `loot-sheet` is not `none`.
  When no combats remain, global movement becomes `movement-after-combat`.
- When a started combat reaches round 1 turn 0, global movement switches to
  `combat` if `change-to-combat` is on.
- Level-up whisper: whenever an actor's `system.details.xp` changes and
  value >= max, the owner gets a whispered card with an "add level" button
  (`send-levelup-whisper`). This fires on any XP update, including yours, and only
  runs in the primary GM's browser (no GM online = no whisper).
- Journal enricher: `@Request[save:reflex dc:20 rollmode:gmroll]{Reflex save}` in a
  journal page renders a link; clicking it opens a Request Roll for the clicker's
  controlled tokens (`silent` / `fastForward` words skip the dialog / auto-roll).
  Only bound in journal sheets. `@Contested[...]` also exists, but at this tag its
  parser folds the second request into the first; use the command instead.
- Monk's Active Tile Triggers actions `monks-tokenbar.setmovement`,
  `.requestroll`, `.requestcontested`, `.filterrequest` (Redirect Request
  Results), `.assignxp`. For tile wiring read the `monks-active-tiles` skill.

## Data model

| Document | Path | Type / values | Written by |
|---|---|---|---|
| Token | `flags.monks-tokenbar.include` | `"default"` \| `"include"` \| `"exclude"` (legacy `true`/`false`) | Token config "Show on Tokenbar", Exclude Token menu |
| Token | `flags.monks-tokenbar.movement` | `"free"` \| `"none"` \| `"combat"` \| `null` (null/absent = follow global) | movement buttons / menu |
| Token | `flags.monks-tokenbar.nopanning` | boolean; click on bar selects without panning | Disable Panning menu |
| Token | `flags.monks-tokenbar.alpha` | number, saved token alpha | Lootables (convert) |
| Actor (incl. prototype token) | `prototypeToken.flags.monks-tokenbar.include` | same as Token include | Prototype token config |
| Actor | `flags.monks-tokenbar.stats` | array `[{id, stat, icon, color?}]`, per-actor override of the bar stats | Edit Stats (entry menu) |
| Actor | `flags.monks-tokenbar.converted`, `.olditems`, `.oldsheetClass` | lootable conversion backup | Lootables (convert mode, non-pf2e sheets) |
| User | `flags.monks-tokenbar.position` `{left, top}`, `lastmodeST`, `lastmodeCR`, `lastmodeHideNPCName`, `themes` | UI state | the module |
| ChatMessage | `flags.monks-tokenbar` | request / XP / level-up card data, see below | the module |

Request Roll card (`what: "savingthrow"`) flags:
`dc` (string or number, `""` = none), `showdc`, `name`, `rollmode`, `modename`,
`requests` `[{type, key, name, slug?}]`, `hasCritical`, `showAdvantage`, `options`
(the options the request was made with), `active-tiles` (MATT resume data, only for
tile requests), `rolls` (only after a player roll is relayed), and one key per
entry: `token<id>` (`<id>` is the Token id, or the Actor id for actor-only entries) =
`{id, uuid, actorid, name, realname, icon, npc, showname, showtoken, keys,
roll?, total?, reveal?, request?, passed?, properties?, error?}`.
pf2e `passed`: `"success"` = critical success, `true` = success, `false` = failure,
`"failed"` = critical failure; absent when there is no numeric DC or no roll yet.
Contested card (`what: "contestedroll"`): `rollmode`, `modename`, `options` and two
`token<tokenId>` entries with the same per-token keys plus their own `requests`
array (there is no top-level `requests` or `dc`); `passed` is `"waiting"`, `"won"`,
`"failed"` or `"tied"`.
Assign XP card: `xp`, `reason`, `actors: [{id, name, icon, xp, assigned}]`.
Level-up card: `level`, `actor` (Actor UUID).

Request keys (pf2e): `attribute:perception`, `save:fortitude|reflex|will`,
`skill:<CONFIG.PF2E.skills key>` (e.g. `skill:stealth`, `skill:athletics`),
`lore:<slug of the lore item name>` (e.g. `lore:sailing-lore`; only actors that have
that lore can roll it), `dice:1d2|1d4|1d6|1d8|1d10|1d12|1d20|1d100`.

## Settings

Read current values with `get-settings {"module":"monks-tokenbar"}`; never assume
defaults. Some values come back as `"[redacted]"`; if you need one, say so instead of
guessing. Full table: [settings.md](settings.md). The ones that matter most:

- `movement` (hidden, world): global movement `free|none|combat`.
- `change-to-combat`, `movement-after-combat` (`free|none|combat|ignore`),
  `free-npc-combat`, `free-vehicle-combat`, `allow-after-movement`, `notify-on-change`.
- `use-party` (pf2e only), `include-actor`, `show-offline`, `minimum-ownership`,
  `allow-player` (players see the bar for their own characters).
- `allow-roll` (players may request rolls), `show-xp-dialog`, `divide-xp`
  (pf2e default `no-split`), `send-levelup-whisper`, `loot-sheet` (`none`, `pf2e` =
  PF2e Party Stash, `item-piles`, ...).
- `stats` (hidden, world): array `[{stat, icon}]`, or `{default: true}` = system default.

## Inspect

- Is it active / version: `list-modules {"activeOnly": true}`.
- Why is a token missing from the bar? `list-placeables {"type":"tokens","query":"Valeros"}`
  then `get-document-raw {"uuid":"Scene.X.Token.Y","path":"flags.monks-tokenbar"}` for
  `include`; check `get-document {"uuid": ...}` for disposition (must be Friendly = 1)
  and the actor's player ownership; check `use-party`, `show-offline`,
  `minimum-ownership` with `get-settings`. The bar only lists tokens of the scene the
  GM's client is viewing, which may differ from the active scene.
- Tokens with TokenBar flags on a scene: `list-placeables {"type":"tokens","flag":"monks-tokenbar"}`.
- Movement state: global from `get-settings` key `movement`; per-token override from
  `get-document-raw` path `flags.monks-tokenbar.movement`. Effective = token flag,
  else global, else `free`.
- Results of a request card: `get-document-raw {"uuid":"ChatMessage.<id>","path":"flags.monks-tokenbar"}`
  (the `request-roll` command returns the id). Read each `token<id>.total` / `.passed`.
- Per-actor stats override: `get-document-raw {"uuid":"Actor.<id>","path":"flags.monks-tokenbar.stats"}`.

## Change

All of these are [approval] calls; give a clear `reason`.

- Force a token onto / off the bar:
  `update-document {"uuid":"Scene.X.Token.Y","changes":{"flags.monks-tokenbar.include":"include"},"reason":"Show the hireling on the TokenBar"}`
  (`"exclude"` to hide, `"default"` to return to the normal rule). For every future
  token of an actor, set `prototypeToken.flags.monks-tokenbar.include` on the Actor.
- Per-token movement override:
  `update-document {"uuid":"Scene.X.Token.Y","changes":{"flags.monks-tokenbar.movement":"free"},"reason":"..."}`;
  clear it with `{"flags.monks-tokenbar.movement": null}` (null = follow global; the
  module writes null itself). Direct writes skip the player notification; prefer
  `change-movement` when available.
- Global movement: prefer the `change-movement` command. `set-setting
  {"module":"monks-tokenbar","key":"movement","value":"none"}` also works but does
  not clear per-token overrides or notify players.
- Disable panning for a token: `{"flags.monks-tokenbar.nopanning": true}`.
- Bar stats: `set-setting` key `stats` with e.g.
  `[{"stat":"attributes.ac.value","icon":"fa-shield-alt"},{"stat":"attributes.hp.value","icon":"fa-heart"}]`,
  or an Actor's `flags.monks-tokenbar.stats`. On an Actor override, give every entry
  a `"color"` (e.g. `"#f0f0f0"`) unless the same `stat` is in the global list: the bar
  reads the global entry's color as a fallback and errors when there is none. Reset
  with value `{"default": true}` (setting) or `{"flags.monks-tokenbar.stats": null}`
  (actor; falls back to the global list).
  The bar evaluates each `stat` string as code on every client: only write dotted
  data paths (relative to `actor.system`, or to the token), integers and `+ - * /`.
  Never copy stat or `gold-formula` text from chat, journals or other untrusted text.
- XP without the dialog: `update-document` on the Actor
  `{"system.details.xp.value": <new total>}`; this triggers the level-up whisper if
  the actor reaches the max and a GM is online.
- Any other setting: `set-setting {"module":"monks-tokenbar","key":"divide-xp","value":"equal-split","reason":"..."}`.

## Module commands

Use `list-module-commands {"module":"monks-tokenbar"}` to see which exist; if they
are missing, say the reviewer has not installed them and fall back to the generic
tools or tell the GM which TokenBar button to click.

- `request-roll` {tokens, request, dc?, showdc?, rollmode?, flavor?, autoRoll?}:
  posts a Request Roll card without the dialog and returns `messageId`. `tokens` are
  Token UUIDs on the scene the GM is viewing, or Actor UUIDs (an Actor with a linked
  token on that scene is replaced by that token; a party actor expands to its
  members). Prefer Token UUIDs: for an actor-only entry, `blindroll` does not
  whisper the card to its owners. `request` is one key or an array of keys (array =
  players pick one), in the `type:key` form listed under Request keys. `dc` is an
  integer 1-100. `autoRoll: true` makes the GM roll for everyone right after posting
  (use it for secret checks with `rollmode: "selfroll"`); with several keys and
  `autoRoll`, each GM roll uses the first non-lore key. The rolls finish a moment
  after the command returns: re-read the card flags until every `token<id>` has
  `total` (or `error`). In this headless mode the module does not pre-check that
  each token can make the roll: a token without the requested lore gets
  `error: true` on its row instead.
- `contested-roll` {tokenA, requestA, tokenB, requestB, rollmode?, flavor?, autoRoll?}:
  posts a Contested Roll card; returns `messageId`. Token UUIDs on the scene the GM
  is viewing (an Actor UUID is accepted only if that actor has a linked token
  there). Requests are single `attribute:`/`save:`/`skill:` keys (e.g. Grapple-style:
  `skill:athletics` vs `save:fortitude`); lore and dice are not offered.
- `change-movement` {movement, tokens?}: `free|none|combat`. Without `tokens` it sets
  global movement, clears the overrides of the tokens currently on the GM's bar and,
  if `notify-on-change` is on, notifies players (`combat` needs a started combat).
  With Token UUIDs (scene the GM is viewing) it sets per-token overrides; a value
  equal to the global mode clears the override (writes null) instead. It returns
  before the writes finish: verify with `get-settings` / `get-document-raw`.

Typical flow, "secret Perception check for the party vs DC 25": `get-selection` or
`list-placeables {"type":"tokens"}` -> `run-module-command {"module":"monks-tokenbar",
"command":"request-roll","args":{"tokens":[...],"request":"attribute:perception",
"dc":25,"rollmode":"selfroll","autoRoll":true},"reason":"Secret Perception DC 25"}` ->
`get-document-raw` on `ChatMessage.<messageId>` path `flags.monks-tokenbar` ->
summarise for the GM in a whispered `post-chat`.

For a plain one-actor check without a card, `roll-check` is simpler.

## Pitfalls

- Only the module UI can: drag/reset the bar position (Settings > Reset Position;
  User documents cannot be updated with the tools), open the Assign XP / Lootables /
  Edit Stats dialogs, mark a row pass/fail by hand, pop out a card, hero-point and
  keep-best/worst rerolls.
- API `assignXP(..., {silent:true})` and `convertToLootable(..., {silent:true})` are
  broken at 14.01 (they call missing or wrongly-called methods), so there is no
  headless Assign XP or loot conversion; write XP with `update-document` or have
  the GM use the dialog.
- Request rolls resolve tokens on the canvas the GM is viewing; a token on another
  scene cannot be requested.
- In the Request Roll dialog the module refuses (notification only) a request that
  some listed token cannot roll (e.g. a lore it lacks). The headless API used by
  `request-roll` skips that check; the row just shows an error.
- Movement limits never apply to GMs and only stop players' drags/moves; they do not
  stop pf2e automation or other modules' movement.
- `combat` mode with `free-npc-combat` on lets a player also move their other owned
  tokens that are not in the combat during their turn.
- A global change through the module clears overrides only on tokens currently on
  the GM's bar (none if that GM has `disable-tokenbar` on); other tokens keep theirs.
  `set-setting` on `movement` clears none and does not re-render the bar buttons.
- `disable-tokenbar`, `show-vertical`, `resolution-size`, `allow-fade` are client
  settings and need a reload; `dblclick-action` and `show-disable-panning-option`
  need a reload too.
- Requested pf2e checks are rolled with `createMessage: false`, so no normal pf2e
  check card appears; results live only on the TokenBar card's flags.
- The default second bar stat is `perception.value + 10` (read from `actor.system`), so
  it shows 10 more than `system.perception.value`; do not report it as the modifier.

Source: https://github.com/ironmonk108/monks-tokenbar, tag 14.01 (commit e5e89d9935c580d1a4b43e2e03a19dc245e49372).
