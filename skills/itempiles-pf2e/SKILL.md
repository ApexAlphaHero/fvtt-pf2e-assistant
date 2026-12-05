---
name: itempiles-pf2e
description: Item Piles: PF2e (itempiles-pf2e) is a settings-only bridge that tells the Item Piles module how the pf2e system works - loot actor type, quantity/price paths, pf2e coin items (pp/gp/sp/cp), item type filters, stacking rules, Rarity/Bulk merchant columns and blocking player previews of unidentified items. It has no settings, flags or API of its own. Use when a GM asks about Item Piles in pf2e, piles/merchants/vaults showing wrong prices, coins, bulk or rarity, spells/feats appearing in loot, unidentified items, or "is item piles set up for pf2e".
---

# Item Piles: PF2e (`itempiles-pf2e`)

## What it does in play

The module is one file (`module.js`). On the `item-piles-ready` hook it calls
`game.itempiles.API.addSystemIntegration(data)` once, handing Item Piles (`item-piles`) a
fixed pf2e configuration. Everything a player sees (piles, merchants, trading, vaults) is
Item Piles; this module only supplies the pf2e defaults. It registers **no settings, no
flags, no hooks of its own after load, and no API**. Requires `item-piles` (verified
3.3.1; also seen working with 3.3.4) and the pf2e system (verified 8.1.2; also seen with 8.7.1).

The integration it supplies (integration `VERSION` string is `"1.0.5"` even though the
module is 1.1.0):

| Item Piles concept | Value from this module | Effect in pf2e |
|---|---|---|
| Actor class type | `loot` | New item piles (e.g. from dropping an item on the canvas) are pf2e Loot actors |
| Item loot class type | `equipment` | Default "loot" item type |
| Weapon / equipment class types | `""` (unset) | |
| Quantity attribute | `system.quantity` | |
| Price attribute | `system.price` | |
| Quantity-for-price attribute | `system.price.per` | Handles "price per N" items (ammo etc.) |
| Item filters | `type` in `action,ancestry,background,class,condition,deity,effect,feat,heritage,lore,melee,spell,spellcastingEntry` | These item types never show in pile/merchant UIs |
| Item similarities | `name`, `type`, `system.temporary.value` | Item Piles treats items as the same item only when these three paths match |
| Item cost transformer | `new game.pf2e.Coins(system.price.value ?? {}).copperValue / 100` | Gives Item Piles an item's price as a gp number (does not divide by `system.price.per`) |
| Preview item transformer | GM sees everything; non-GM gets `false` for items whose `identificationStatus` is `"unidentified"` | Players cannot preview unidentified items |
| Item transformer | returns item unchanged | |
| Pile defaults: merchant columns | "Rarity" (`system.traits.rarity`, mapped to PF2E.TraitCommon/Uncommon/Rare/Unique) and "Bulk" (`system.bulk.value`, `0` shown blank), both buying and selling | Extra columns in merchant windows |
| Token flag defaults | `flags.pf2e.linkToActorSize = false`, `flags.pf2e.autoscale = false` | Token flags Item Piles applies to pile tokens |
| Currencies (all `type: "item"`) | Platinum `{#}PP` rate 10; **Gold `{#}GP` primary, rate 1**; Silver `{#}SP` 0.1; Copper `{#}CP` 0.01 | Coins are items referenced by UUID in `pf2e.equipment-srd` (`JuNPeK5Qm1w6wpb4` pp, `B6B7tBWJSqOBz5zz` gp, `5Ew82vBF9YfaiY9f` sp, `lzJ8AVhRcbFul5fh` cp), not actor attributes |
| Vault styles | `[]` | |
| System hooks | none | |

## Data model

- This module stores **nothing**. Do not look for `flags.itempiles-pf2e`; `get-settings
  {"module":"itempiles-pf2e"}` returns an error ("No settings") and that is expected.
- Item Piles copies the integration into **its own world settings** (namespace `item-piles`).
  Expect these keys (all with `shownInMenu: false`, i.e. they live behind Item Piles'
  own settings menu): `actorClassType`, `itemClassLootType`, `itemClassWeaponType`,
  `itemClassEquipmentType`, `itemQuantityAttribute`, `itemPriceAttribute`,
  `quantityForPriceAttribute`, `itemFilters`, `itemSimilarities`, `currencies`,
  `secondaryCurrencies`, `pileDefaults`, `tokenFlagDefaults`, `vaultStyles`, and
  `systemVersion` (= `"1.0.5"`, the integration's VERSION). `tokenFlagDefaults` comes back
  `"[redacted]"` from `get-settings`, so it cannot be read with the tools. Current values may
  have been edited by the GM; always read them rather than assuming the table above.
- Pile state lives on tokens/actors under `flags.item-piles` (Item Piles' data, not this
  module's). Typical keys: `flags.item-piles.data.enabled` (bool),
  `flags.item-piles.data.type` (`"pile"`, `"merchant"`, ...), merchant extras such as
  `infiniteQuantity`, `displayQuantity`, and `flags.item-piles.version`. The full key set
  belongs to Item Piles; only read or change keys you have seen on the document.
- The visible effect of this module on a pile token is `flags.pf2e.linkToActorSize: false`
  and `flags.pf2e.autoscale: false` (as seen on a pile token).

## Inspecting

1. Confirm both modules are active: `list-modules {"activeOnly": true}` -> look for
   `item-piles` and `itempiles-pf2e`.
2. Read the effective configuration: `get-settings {"module": "item-piles"}`. Compare
   `itemFilters`, `itemSimilarities`, `actorClassType`, price/quantity paths and
   `currencies` with the table above to tell whether the GM changed them. Large values come
   back as an outline (`currencies` usually comes back as `tooLarge` with the four coin
   entries listed by name).
3. Find piles and merchants on a scene:
   `list-placeables {"type": "tokens", "flag": "item-piles"}`.
4. Read one pile's config:
   `get-document-raw {"uuid": "Scene.<sceneId>.Token.<tokenId>", "path": "flags.item-piles"}`
   and, for its size behaviour, `path: "flags.pf2e"`.
5. Read a pile's contents/coins: `get-actor {"actor": "<name or uuid>", "includeItems": true}`
   (piles created by dropping an item are pf2e `loot` actors; a pile/merchant can also be
   another actor type the GM converted; coins are items in the inventory).
6. Explain a price: `get-document {"uuid": "<item uuid>"}` and convert `system.price.value`
   (pp/gp/sp/cp) to gp: pp*10 + gp + sp/10 + cp/100. That is the module's cost value; Item
   Piles reads `system.price.per` separately as the quantity bought for that price.

## Changing things

- This module has nothing to set. Its behaviour is changed only by editing Item Piles'
  settings. These settings are not shown in the plain module-settings list
  (`shownInMenu: false`); Item Piles edits them in its own settings menu. Prefer telling the
  GM to use that menu.
- If the GM explicitly wants it done through the tools, `set-setting` on `item-piles`
  works for simple values, e.g. to stop a type being hidden from piles:
  ```
  set-setting {"module": "item-piles", "key": "itemFilters",
    "value": [{"path": "type", "filters": "action,ancestry,background,class,condition,deity,effect,feat,heritage,lore,melee,spellcastingEntry"}],
    "reason": "Allow spell items to appear in item piles (GM request)"}
  ```
  Read the current value with `get-settings` first, change only what was asked, and send
  the whole value back (arrays/objects are replaced, not merged). Whether Item Piles later
  re-applies the integration over GM edits was not checked; re-read after a reload. Do not hand-edit
  `currencies` (each entry carries full item data); send the GM to Item Piles' currency
  editor instead.
- To make an existing pile token follow pf2e's size linking again:
  ```
  update-document {"uuid": "Scene.<sceneId>.Token.<tokenId>",
    "changes": {"flags.pf2e.linkToActorSize": true},
    "reason": "Let this pile token follow its actor's size"}
  ```
- Turning a token into a pile/merchant, adding coins, trading and buying are Item Piles
  features; do them through Item Piles' own UI (e.g. its actor sheet header button), not by
  writing `flags.item-piles` by hand, unless the GM asks to flip a key you have already
  seen on that document (e.g. `flags.item-piles.data.enabled`).

## Pitfalls

- Version mismatch: module 1.1.0 is verified for Foundry 14 and pf2e 8.1.2; newer pf2e or
  Item Piles releases may differ. If prices, coins or bulk misbehave, check the
  pf2e data paths it relies on (`system.price.value`, `system.price.per`,
  `system.bulk.value`, `system.traits.rarity`, `system.temporary.value`) on an actual
  item with `get-document-raw` before blaming configuration.
- The integration is handed over once, in a `Hooks.once("item-piles-ready")` handler; if
  Item Piles is inactive nothing happens.
- Integration `VERSION` is still `"1.0.5"`; Item Piles' `systemVersion` setting shows
  that, not 1.1.0. That is normal, not a sign of an outdated install.
- Unidentified items are hidden from players only in Item Piles' *preview*; the GM always
  sees them. Identifying items is done in pf2e, not in either module.
- Item types `action, ancestry, background, class, condition, deity, effect, feat, heritage,
  lore, melee, spell, spellcastingEntry` are filtered out of pile UIs by design. A raw `spell`
  item not showing is the filter working; other item types (e.g. consumables such as
  scrolls) are not in the filter.
- Coins are items; a pile's money is its treasure items' quantities, and the primary
  currency is gp. The module supplies no secondary currencies (`secondaryCurrencies` is `[]`
  by default).
- The module supports PF2e only (changelog 1.1.0: SF2e support "has hit a roadblock").

Source: https://github.com/mechamaya/itempiles-pf2e at tag v1.1.0 (commit 0a15b8b74abfb642033124ea4d88969cf0337b29), files module.json, module.js, README.md, CHANGELOG.md; read-only checks of get-settings (item-piles) and list-placeables/get-document-raw on pile tokens in a live world.
