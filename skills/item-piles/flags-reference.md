# Item Piles flag reference (v3.3.4)

Namespace: `item-piles`. All keys below are read with defaults merged in; **only keys that
differ from the default are stored** (the module strips default-valued keys on save).
A missing key means "default". Defaults come from, in order: the table below
(`CONSTANTS.PILE_DEFAULTS`), then the system integration's `PILE_DEFAULTS`, then the world
setting `pileDefaults` (the pf2e integration adds Rarity and Bulk `merchantColumns`).

## Pile config: `flags.item-piles.data` (Token, Token `delta`, Actor, Actor `prototypeToken`)

| Key | Type / allowed values | Default | Meaning |
|---|---|---|---|
| `enabled` | bool | `false` | Is an item pile at all. Nothing else applies when false |
| `type` | `"pile"` \| `"container"` \| `"merchant"` \| `"vault"` (UI choices); `"auctioneer"`/`"banker"` exist as constants but are not in the UI | `"pile"` | Which interface opens. Legacy flags `isMerchant`/`isContainer` without `type` are migrated on read |
| `distance` | number (grid units) | `1` | How close a player's owned token must be to interact; `0` = no limit |
| `macro` | string (macro name/UUID) | `""` | Macro the module runs on pile interactions (see macro execution types) |
| `deleteWhenEmpty` | `"default"` \| `true` \| `false` | `"default"` | `"default"` follows world setting `deleteEmptyPiles`. Only piles/containers (lootable) are auto-deleted |
| `canStackItems` | `"yes"` \| `"no"` \| `"alwaysyes"` \| `"alwaysno"` | `"yes"` | Item stacking in this pile; `always*` ignores per-item `canStack` |
| `canInspectItems` | bool | `true` | Players may open item previews |
| `displayItemTypes` | bool | `false` | Group items by type in the UI |
| `description` | string (HTML) | `""` | Text shown in the pile UI |
| `overrideItemFilters` | `false` or array like setting `itemFilters` | `false` | Per-pile item filters |
| `overrideCurrencies` | `false` or array like setting `currencies` | `false` | Per-pile currency list (holds full item data; edit only in UI) |
| `overrideSecondaryCurrencies` | `false` or array | `false` | Per-pile secondary currencies |
| `requiredItemProperties` | array | `[]` | Items must match these properties to be accepted |
| `displayOne` | bool | `false` | Token shows the single item's image when the pile holds one item |
| `showItemName` | bool | `false` | Token is named after the single item |
| `overrideSingleItemScale` | bool | `false` | Use `singleItemScale` for single-item token |
| `singleItemScale` | number | `1.0` | |
| `shareItemsEnabled` | bool | `false` | Items are split between players (Split button) |
| `shareCurrenciesEnabled` | bool | `true` | Currencies must be shared/split |
| `takeAllEnabled` | bool | `false` | Shows a "Take all" button |
| `splitAllEnabled` | bool | `true` | Shows the split button |
| `activePlayers` | bool | `false` | Split only among players currently logged in |
| `closed` | bool | `false` | Container closed (containers only) |
| `locked` | bool | `false` | Container locked (containers only) |
| `closedImage`, `emptyImage`, `openedImage`, `lockedImage` | string path; may contain `*` wildcard | `""` | Token image per container state |
| `closedImages`, `emptyImages`, `openedImages`, `lockedImages` | array of paths | `[]` | Wildcard expansions (filled by the UI) |
| `closeSound`, `openSound`, `lockedSound`, `unlockedSound` | string path (wildcard ok) | `""` | Container sounds |
| `closeSounds`, `openSounds`, `lockedSounds`, `unlockedSounds` | array | `[]` | Wildcard expansions |
| `merchantImage` | string | `""` | Portrait in merchant UI |
| `infiniteQuantity` | bool | `false` | Merchant never runs out of items |
| `infiniteCurrencies` | bool | `true` | Merchant has unlimited money when buying from players |
| `purchaseOnly` | bool | `false` | Merchant only sells, never buys |
| `hideNewItems` | bool | `false` | Items added to merchant start hidden |
| `hideItemsWithZeroCost` | bool | `false` | |
| `keepZeroQuantity` | bool | `false` | Keep sold-out items listed |
| `onlyAcceptBasePrice` | bool | `true` | Merchant only buys items for their base price (not custom price groups) |
| `displayQuantity` | `"yes"` \| `"no"` \| `"alwaysyes"` \| `"alwaysno"` | `"yes"` | Show stock counts |
| `buyPriceModifier` | number (1 = 100%) | `1` | Multiplier on prices when players buy |
| `sellPriceModifier` | number | `0.5` | Multiplier when players sell to the merchant |
| `itemTypePriceModifiers` | array of `{type, category, override, buyPriceModifier, sellPriceModifier}`; `type` is an item type or `"custom"` (then `category` matches the item's custom category) | `[]` | Per item type modifiers; multiply unless `override` |
| `actorPriceModifiers` | array of `{actorUuid, buyPriceModifier, sellPriceModifier, override}` | `[]` | Per buyer modifiers |
| `tablesForPopulate` | array (set by the merchant "Populate Items" tab) | `[]` | Tables used by refresh/populate |
| `merchantColumns` | array of `{label, path, formatting, buying, selling, mapping}` | `[]` (pf2e world default adds Rarity, Bulk) | Extra columns |
| `hideTokenWhenClosed` | bool | `false` | |
| `openTimes` | `{enabled: bool, status: "open"\|"closed"\|"auto", open:{hour,minute}, close:{hour,minute}}` | enabled false, status open, 9:00-18:00 | `"auto"` needs Simple Calendar |
| `closedDays`, `closedHolidays` | array of weekday names / Simple Calendar note categories | `[]` | |
| `refreshItemsOnOpen` | bool | `false` | Re-roll stock when the shop opens |
| `refreshItemsDays`, `refreshItemsHolidays` | array | `[]` | |
| `logMerchantActivity` | bool | `false` | Writes to `flags.item-piles.log` |
| `overheadCost` | array | `[]` | |
| `cols`, `rows` | number | `10`, `5` | Vault grid size |
| `restrictVaultAccess` | bool | `false` | Non-owners need a `vaultAccess` entry to view |
| `vaultExpansion` | bool | `false` | Grid space unlocked by expander items |
| `baseExpansionCols`, `baseExpansionRows` | number | `0` | Space unlocked without expanders |
| `vaultAccess` | array of `{uuid (User or Actor), view, organize, items:{withdraw,deposit}, currencies:{withdraw,deposit}}` | `[]` | Entries only count when that user/actor's owner is the viewer |
| `logVaultActions` | bool | `false` | |
| `vaultLogType` | `"user_actor"` \| `"user"` \| `"actor"` | `"user_actor"` | |

## Other pile-level flags

| Path | Where | Meaning |
|---|---|---|
| `flags.item-piles.version` | Token, Actor, prototypeToken, Item | Module version that last wrote the data (e.g. `"3.3.4"`) |
| `flags.item-piles.sharing` | Actor (pile) | Who already took their share of items/currencies; written by the module |
| `flags.item-piles.log` | Actor (merchant/vault) | Array of activity log entries |
| `flags.item-piles.publicTradeId`, `flags.item-piles.tradeUsers` | ChatMessage | Trade cards |
| `flags.item-piles.temporary_item` | Item | Marks transient currency item data |

## Item config: `flags.item-piles.item` (Item documents)

Edited in the item's header "Configure" button or the cog in the merchant UI. Sparse like above.

| Key | Type | Default | Meaning |
|---|---|---|---|
| `hidden` | bool | `false` | Hidden in merchant (GM eye icon) |
| `notForSale` | bool | `false` | Shown but cannot be bought (stall icon) |
| `infiniteQuantity` | `"default"` \| `"yes"` \| `"no"` | `"default"` | Per item override of the merchant setting |
| `displayQuantity` | `"default"` \| `"yes"` \| `"no"` | `"default"` | |
| `free` | bool | `false` | Costs nothing |
| `keepZeroQuantity` | bool | `false` | |
| `disableNormalCost` | bool | `false` | Only the custom `prices` groups apply |
| `purchaseOptionsAsSellOption` | bool | `false` | |
| `cantBeSoldToMerchants` | bool | `false` | |
| `isService` | bool | `false` | Buying does not add the item, only pays (Services tab) |
| `keepOnMerchant` | bool | `false` | |
| `macro` | string | `""` | Macro run when bought (receives buyer, seller, item, quantity) |
| `customCategory` | string | `""` | Category heading in merchant UI; also matched by `itemTypePriceModifiers` type `"custom"` |
| `prices` | array of price groups (each an array of cost entries) | `[]` | Alternative purchase options; edit in UI (entries embed item data) |
| `sellPrices` | array of price groups | `[]` | |
| `overheadCost` | array | `[]` | |
| `buyPriceModifier`, `sellPriceModifier` | number | `1` | Multiplied into merchant modifiers |
| `craftingComponents`, `breakdownComponents` | array | `[]` | |
| `vaultExpander` | bool | `false` | Item unlocks vault space |
| `vaultSlot` | any | `null` | |
| `addsCols`, `addsRows` | number | `0` | Space added by an expander |
| `x`, `y` | number \| null | `null` | Vault grid position |
| `width`, `height` | number | `1` | Vault grid footprint |
| `flipped` | bool | `false` | Rotated in vault |
| `vaultImage`, `vaultImageFlipped` | string | `""` | |
| `canStack` | `"default"` \| `"yes"` \| `"no"` | `"default"` | Per item stacking override |

## Macro execution types (`macro` on a pile receives `action`)

`tradeItems, addItems, removeItems, transferItems, transferAllItems, updateCurrencies,
addCurrencies, removeCurrencies, transferCurrencies, transferAllCurrencies, setAttributes,
addAttributes, removeAttributes, transferAttributes, transferAllAttributes,
transferEverything, closeItemPile, lockItemPile, unlockItemPile, openItemPile,
splitInventory, renderInterface`
