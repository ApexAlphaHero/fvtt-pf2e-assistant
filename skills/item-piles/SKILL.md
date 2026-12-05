---
name: item-piles
description: Item Piles (item-piles) turns tokens and actors into interactive inventories - loot piles players pick items and coins from, containers that open/close/lock, merchants that buy and sell, grid vaults - and adds player-to-player trading and giving items. Config lives in flags.item-piles on tokens, actors and items. Use when a GM mentions Item Piles, a loot pile, chest, container, merchant, shop, vault, split loot, take all, buy/sell price modifiers, Default Item Pile, trading, or asks to make a token lootable, stock a shop, or why a pile or merchant behaves oddly.
---

# Item Piles (`item-piles`) - v3.3.4

## What it does in play

- Every pile is an **Actor** (in pf2e a `loot` actor by default) plus its token. When
  `flags.item-piles.data.enabled` is true, double-clicking the token (or clicking it in the
  Actors sidebar) opens Item Piles' own window instead of the actor sheet. Players need a
  token they own within `distance` grid units (`distance` 0 = no limit), and players can
  loot a `pile`/`container` only while a GM is connected. A GM who has a token selected
  (controlled) and double-clicks the pile inspects it **as** that token (the docs say to
  hold Left Shift; the 3.3.4 code just uses the controlled token).
- Pile types (`type`): `pile` (loose loot), `container` (has closed/locked state, images and
  sounds), `merchant` (buy/sell with price modifiers, services, populate from roll tables,
  optional opening hours), `vault` (grid inventory with per-user/actor access).
  `auctioneer`/`banker` exist as constants only; the config UI offers just the four.
- Dropping an item from a sheet/sidebar onto the canvas creates a new pile from the
  **Default Item Pile** actor (created on first drop; id in setting `defaultItemPileActorID`,
  empty until that happens). The docs advise: do not reconfigure the
  default pile, duplicate it and configure the copy.
- Dropping an item on another player's token offers it to them (`enableGivingItems`);
  the Trade button under the player list starts a trade (`enableTrading`).
- Loot sharing: with `shareCurrenciesEnabled` (default true) currencies must be split; the
  split counts only users who have an **assigned character** (owning one is not enough;
  a GM with an assigned character counts too), and only logged-in ones if `activePlayers`.
- A GM can drop a RollTable (or a folder of tables) onto a pile's open Item Piles window
  to add the rolled items; text results like `3gp`, `1d6gp`, `2d6gp 50sp` add coins (only
  the last coin text result of a roll is kept). The vault window does not accept tables.
- pf2e: the `itempiles-pf2e` module supplies the system integration (loot actor type,
  `system.quantity`, `system.price`, pf2e coin items pp/gp/sp/cp with **gp primary**,
  Rarity + Bulk merchant columns, item-type filters). See the `itempiles-pf2e` skill.

## Data model

Namespace `item-piles`. Full key tables: [flags-reference.md](flags-reference.md).

| Path | On | Contents |
|---|---|---|
| `flags.item-piles.data` | Actor, `prototypeToken`, TokenDocument, token `delta` | Pile config object (keys `enabled`, `type`, `distance`, merchant/container/vault keys) |
| `flags.item-piles.version` | same + Items | Version string of the last write, e.g. `"3.3.4"` |
| `flags.item-piles.item` | Item | Per-item config (merchant `hidden`, `notForSale`, `isService`, custom `prices`, vault `x`/`y`, ...) |
| `flags.item-piles.sharing` | pile Actor | Who already took their share (module-written; do not edit) |
| `flags.item-piles.log` | merchant/vault Actor | Activity log array (module-written) |
| `flags.item-piles.publicTradeId`, `.tradeUsers` | ChatMessage | Trade cards |

Rules the source enforces:

- **Sparse storage.** The module merges defaults (constants -> system integration ->
  world setting `pileDefaults`) on every read and strips keys equal to the default on
  save. A missing key means "default". A pile can be just
  `{"enabled": true, "type": "pile"}`.
- **Where it reads from.** Unlinked token (`actorLink: false`): the **TokenDocument's**
  `flags.item-piles.data` is authoritative; the module also mirrors it into
  `delta.flags.item-piles.data`. Linked token: the **Actor's** flags are authoritative; the
  module mirrors them into `prototypeToken` and into the actor's tokens on the scene the
  GM is currently viewing (tokens on other scenes keep stale copies, which are not read).
- Legacy data without `type` but with `isMerchant`/`isContainer` is read as
  `merchant`/`container`.
- Items in a pile are ordinary embedded Items of the pile actor. Coins in pf2e are
  treasure items (Platinum/Gold/Silver/Copper Pieces), not actor attributes.

Typical shapes: an unlinked NPC token set up as a merchant carries
`{"enabled":true,"type":"merchant","infiniteQuantity":true,"displayQuantity":"alwaysno"}` on
both the token and its delta while the base actor has no Item Piles flags; a linked token can
be a `pile`. Always read the actual flags rather than assuming.

## Settings that matter

All Item Piles settings are `config: false`: they are not in Foundry's settings list. The
GM edits them in Configure Settings -> Item Piles -> **Configure Module** (Item Piles'
own settings app). Read current values with `get-settings {"module":"item-piles"}` - never
assume. Full list: [settings-reference.md](settings-reference.md). Most-asked:

| Key | Effect |
|---|---|
| `outputToChat` | 0 off, 1 public, 2 private (GM + user), 3 blind (GM only): chat cards when things are taken |
| `deleteEmptyPiles` | Auto-delete empty `pile`/`container` tokens (per-pile `deleteWhenEmpty: "default"` follows it) |
| `enableDroppingItems` | Players can drop items on the canvas to make piles |
| `enableTrading`, `showTradeButton`, `enableGivingItems`, `inspectItemsInTrade` | Trading / giving |
| `hideTokenBorder` | `"everyone"`, `"players"`, `"show"` |
| `populationTablesFolder` | Folder that filters tables in the merchant Populate Items tab |
| `currencies`, `itemFilters`, `itemSimilarities`, `pileDefaults`, ... | System settings, set by the pf2e integration; overwritten when that integration's version rises |

## Inspect

1. Module present: `list-modules {"activeOnly": true}` -> `item-piles` (and `itempiles-pf2e`).
2. Find piles on a scene:
   `list-placeables {"type": "tokens", "flag": "item-piles"}` (add `"scene"` for another
   scene). A token with the namespace may still have `enabled: false` - check it.
3. Read a pile's config:
   `get-document-raw {"uuid": "Scene.<s>.Token.<t>", "path": "flags.item-piles"}` and
   `get-document-raw {"uuid": "Scene.<s>.Token.<t>", "path": "actorLink"}`.
   If `actorLink` is true, read the actor instead: get `actorId` with
   `get-document-raw {"uuid": "...Token.<t>", "path": "actorId"}`, then
   `get-document-raw {"uuid": "Actor.<id>", "path": "flags.item-piles"}`.
   Fill missing keys from the defaults in flags-reference.md and `pileDefaults`.
4. Contents: `get-actor {"actor": "<actor name or uuid>", "includeItems": true}` (for an
   unlinked token the items are on the token's synthetic actor; if `get-actor` cannot
   reach it, use the `pile-summary` module command). Coins appear as treasure items.
5. Per-item merchant config:
   `get-document-raw {"uuid": "<Item uuid>", "path": "flags.item-piles.item"}`.
6. Sidebar pile actors (merchants kept off-scene, Default Item Pile):
   `find-actors {"type": "loot"}` then step 3 on `Actor.<id>`. Merchants can also be
   `npc`/`character` actors.
7. If `list-module-commands {"module": "item-piles"}` lists commands, prefer
   `pile-summary` - it returns the merged (defaults applied) config, items and coins.

## Change

Prefer module commands (below) when they exist: they go through Item Piles' API, which
updates token, delta, actor and prototype together, refreshes token art, plays container
sounds and fires its hooks. Raw `update-document` writes flags only.

Flag edits with `update-document` [approval]:

- **Unlinked token** - write both copies in one call:
  ```json
  {"uuid": "Scene.<s>.Token.<t>",
   "changes": {"flags.item-piles.data.sellPriceModifier": 0.25,
               "delta.flags.item-piles.data.sellPriceModifier": 0.25},
   "reason": "The smith buys at 25%"}
  ```
- **Linked actor** - write the actor and its prototype token:
  ```json
  {"uuid": "Actor.<id>",
   "changes": {"flags.item-piles.data.distance": 2,
               "prototypeToken.flags.item-piles.data.distance": 2},
   "reason": "Let players loot from 2 squares"}
  ```
  then the same `flags.item-piles.data.*` key on each placed token of that actor
  (`list-placeables` -> token UUIDs) so all copies agree.
- **Make an existing token a pile** (no art/name change): set
  `flags.item-piles.data.enabled: true` and `flags.item-piles.data.type: "<pile|container|merchant|vault>"`
  (plus the `delta.` copies if unlinked, or actor + `prototypeToken.` if linked).
  Turn off with `enabled: false`; leave the other keys.
- **Reset a key to default**: set it to its default value (sparse cleanup happens on the
  module's next save), or delete with `"flags.item-piles.data.-=<key>": null`.
- **Item merchant flags**:
  `{"uuid": "<Item uuid>", "changes": {"flags.item-piles.item.hidden": true}, "reason": "..."}`.
  Useful keys: `hidden`, `notForSale`, `free`, `isService`, `infiniteQuantity`
  (`"default"|"yes"|"no"`), `customCategory` (string), `buyPriceModifier`/`sellPriceModifier`.
- **Base price** of a pf2e item is the item's own `system.price.value` (`{"gp": 5, "sp": 2}`),
  not an Item Piles flag.
- **Stock a merchant/pile from compendium**: `search-compendium` for UUIDs, then
  `add-from-compendium {"actor": "<pile actor>", "uuids": [...], "reason": "..."}`, or the
  `add-items` command (stacks with existing items, checks vault space).
- **World settings**: `set-setting {"module": "item-piles", "key": "deleteEmptyPiles", "value": true, "reason": "..."}`.
  Do not set client-scope keys, hidden bookkeeping keys, or the big array settings
  (`currencies`, `itemFilters`, `pricePresets`, `vaultStyles`) - those are edited in the
  module's settings app.

Value types to respect: booleans are JSON booleans; `deleteWhenEmpty` is `"default"`,
`true` or `false`; `canStackItems`/`displayQuantity` are `"yes"|"no"|"alwaysyes"|"alwaysno"`;
price modifiers are numbers where `1` = 100%; `distance` is grid units (`0` = no limit).

## Module commands

Use `list-module-commands {"module": "item-piles"}`; only commands it lists exist. Proposed:
`pile-summary` (read), `turn-into-pile`, `revert-pile`, `update-pile`, `container-state`
(open/close/lock/unlock), `add-items`, `add-currencies`, `remove-currencies`,
`transfer-everything`, `split-pile`, `refresh-merchant`, `roll-table-into-pile`,
`show-pile-to-users`. Every command that changes or opens a pile refuses a pile whose config
has a `macro` set (Item Piles would run that world macro) - say so and send the GM to the
pile's UI. Currency strings are plain amounts plus the abbreviations from `currencies`
(`"5gp 3sp"`; no dice). Examples:

```json
{"module": "item-piles", "command": "pile-summary", "args": {"target": "Scene.<s>.Token.<t>"}}
{"module": "item-piles", "command": "container-state", "args": {"target": "Scene.<s>.Token.<t>", "state": "unlock"}, "reason": "Rogue picked the chest lock"}
{"module": "item-piles", "command": "update-pile", "args": {"target": "Scene.<s>.Token.<t>", "changes": {"sellPriceModifier": 0.25, "purchaseOnly": false}}, "reason": "..."}
{"module": "item-piles", "command": "add-currencies", "args": {"target": "Scene.<s>.Token.<t>", "currencies": "12gp 5sp"}, "reason": "..."}
```

`turn-into-pile`: if the Default Item Pile actor exists, its whole config (including its
`macro`) overwrites the token's existing Item Piles config before `type` is applied; it
sets the token art/name like the module does. `revert-pile` only sets `enabled: false`;
the token keeps the pile image and name. `split-pile` divides among users with an
assigned character (only logged-in ones if `activePlayers`). `show-pile-to-users` needs
each chosen user to have an assigned character. `refresh-merchant` refuses a merchant
with no Populate Items tables (otherwise it would only delete the stock) and, like
`roll-table-into-pile`, resets drawn results on world tables. `transfer-everything`
deletes the source afterwards if it is an empty `pile`/`container` token and
`deleteWhenEmpty` applies.

## Only the module's UI can do

- Price groups / alternative prices (`prices`, `sellPrices`), currency overrides,
  vault access lists, item filters, merchant columns, populate tables: these embed item
  data or complex arrays - use the pile's **Configure** header button (Item Piles config
  window) or the item's **Configure** header button.
- Buying, selling and trading as a player, and taking items as a specific character.
- The Item Piles settings app (system settings, styles, presets).

## Pitfalls

- Writing only the token flag of an unlinked pile, or only the actor flag of a linked one,
  is fine for reads, but write both copies as shown so the module's own saves stay consistent.
- Raw flag edits may not change token art: container closed/opened/locked images,
  `displayOne`, `showItemName` are recomputed by Item Piles on `updateActor` and when items
  in the pile are created/updated/deleted, never on `updateToken`. An unlinked token's raw
  flag edit can therefore leave stale art. Use `container-state` / `update-pile`.
- Raw `closed`/`locked` edits skip sounds, hooks and the pile macro.
- Empty piles are auto-deleted only for `pile`/`container` types, never merchants/vaults.
- Players need an assigned character for splitting; "Split shows wrong number of players"
  is fixed in User Configuration, not in Item Piles.
- `get-settings` shows `tokenFlagDefaults` and `hideTokenBorder` as `"[redacted]"` (the
  tool's secret filter); they are not secrets. pf2e's `tokenFlagDefaults` is
  `{"flags": {"pf2e": {"linkToActorSize": false, "autoscale": false}}}`; ask the GM to
  check `hideTokenBorder` in the settings app.
- System settings (`currencies`, `itemFilters`, ...) get overwritten when the pf2e
  integration version increases; local edits there may not survive.
- `openTimes.status: "auto"` needs Simple Calendar; without it use `"open"`/`"closed"`.
- pf2e loot actors have their own Loot/Merchant sheet; while Item Piles is enabled on
  the actor, opening it shows Item Piles' window instead. Holding Left Ctrl while
  double-clicking opens the real sheet (keybinding "Force open inventory modifier";
  client setting `invertSheetOpen` swaps the two). The Item Piles config window is the
  "Configure" button in the actor sheet header.
- Prefer setting a key to its default value over a `-=` delete; the module ignores stray
  `-=key` entries it finds in stored pile flags when reading them.
- Empty-pile deletion applies only to placed tokens, and players cannot loot piles or
  containers while no GM is logged in.

Source: https://github.com/fantasycalendar/FoundryVTT-ItemPiles tag `3.3.4`
(commit 85ab971406623fb1c5d01eb1f093fe4855ede6e4): src/constants/constants.js,
src/constants/settings.js, src/helpers/pile-utilities.js, src/API/api.js,
src/API/private-api.js, docs/.
