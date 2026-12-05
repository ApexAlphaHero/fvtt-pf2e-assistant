# Item Piles settings reference (v3.3.4)

Every setting is registered with `config: false`: none appear in Foundry's own settings
list. The GM reaches them through Configure Settings -> Item Piles -> "Configure Module"
(menu `configure-settings`), which opens Item Piles' own settings app (tabs include a
"System Specific Settings" tab). Read live values with
`get-settings {"module":"item-piles"}`; never assume the defaults below.

## World settings

| Key | Type | Default | What it does |
|---|---|---|---|
| `outputToChat` | number 0-3 | `1` | Chat messages when items are taken: 0 Off, 1 Public, 2 Private (GM + user), 3 Blind (GM only) |
| `enableDroppingItems` | bool | `true` | Users may drop items on the canvas to create piles |
| `enableTrading` | bool | `true` | Player-to-player trading |
| `enableGivingItems` | bool | `true` | Drop an item on another token to offer it |
| `showTradeButton` | bool | `true` | Trade button under the player list |
| `deleteEmptyPiles` | bool | `false` | Auto-delete empty piles/containers (per-pile `deleteWhenEmpty: "default"` follows this) |
| `inspectItemsInTrade` | bool | `true` | Click items in a trade to preview |
| `populationTablesFolder` | string | `"root"` | Folder name filtering RollTables in the merchant Populate Items tab |
| `pricePresets` | array | `[]` | Reusable price groups for the item editor |
| `hideTokenBorder` | `"everyone"` \| `"players"` \| `"show"` | `"everyone"` | Hide hover border on pile tokens; `get-settings` shows it as `"[redacted]"` (tool filter, not a secret) |
| `customItemCategories` | array | `[]` | Suggestions for item `customCategory` |
| `cssVariables` | object | system/defaults | UI colours |
| `vaultStyles` | array | `[]` | Vault item styling rules |

## System settings (`system: true`; overwritten when the system integration version rises)

| Key | Type | Value set by the pf2e integration (`itempiles-pf2e`) |
|---|---|---|
| `actorClassType` | string | `"loot"` (actor type used for new piles) |
| `itemClassLootType` / `itemClassWeaponType` / `itemClassEquipmentType` | string | `"equipment"` / `""` / `""` |
| `itemQuantityAttribute` | string path | `"system.quantity"` |
| `itemPriceAttribute` | string path | `"system.price"` |
| `quantityForPriceAttribute` | string path | `"system.price.per"` |
| `itemPreviewPermissionLevel` | number 1/2/3 (Limited/Observer/Owner) | `1` |
| `itemFilters` | array of `{path, filters}` (`filters` is a comma-separated string) | `type` in `action,ancestry,background,class,condition,deity,effect,feat,heritage,lore,melee,spell,spellcastingEntry` |
| `itemSimilarities` | array of paths | `["name","type","system.temporary.value"]` |
| `unstackableItemTypes` | array | `[]` |
| `currencies` | array of `{type:"item"\|"attribute", name, img, abbreviation, data:{uuid,item}\|{path}, primary, exchangeRate}` | pp (10), **gp primary (1)**, sp (0.1), cp (0.01), all `type:"item"` |
| `secondaryCurrencies` | array | `[]` |
| `currencyDecimalDigits` | number | `0.00001` (only used with a single currency) |
| `pileDefaults` | object (pile flag defaults) | `merchantColumns` Rarity + Bulk |
| `tokenFlagDefaults` | object (merged into new pile tokens) | `{"flags":{"pf2e":{"linkToActorSize":false,"autoscale":false}}}`; `get-settings` shows it as `"[redacted]"` |

## Hidden bookkeeping (do not change)

`welcome-shown`, `systemVersion` (integration version, `"1.0.5"` here), `systemFound`,
`systemNotFoundWarningShown`, `defaultItemPileActorID` (id of the "Default Item Pile" actor,
empty until the first item is dropped on a canvas).

## Client settings (per browser; do not set them through the tools)

`invertSheetOpen` (double-click opens sheet, Ctrl+double-click opens pile UI),
`hideActorHeaderText`, `hideActorHeaderButton`, `preloadFiles`, `debug`, `debugHooks`.
