# PF2e Toolbelt 3.62.0 data model

The module writes everything with `doc.setFlag("pf2e-toolbelt", "<toolKey>.<path>", value)`, so the
source path is always `flags.pf2e-toolbelt.<toolKey>.<path>`. The one exception is the Add Effect
region behavior, which writes `flags.pf2e-toolbelt.regions.effect`. Read with
`get-document-raw {"uuid": "...", "path": "flags.pf2e-toolbelt"}`.

## Wall: Auto Cover
| Path | Values | Notes |
|---|---|---|
| `autoCover.mode` | `default` `none` `normal` | Anything else counts as `default`, which uses world `autoCover.wallDefaultMode` (`move`/`none`/`normal`). `move` = the wall gives cover only if it also blocks movement |
| `autoCover.level` | `default` `lesser` `standard` `greater` | `default` uses `autoCover.wallDefaultLevel` |

The wall config sheet has a "PF2e Toolbelt" fieldset that sets the same two fields. It appears only while
`autoCover.coverEnabled` is not `disabled` or `manual`.

## Character: Hero Actions
`heroActions.actions`: `[{ "uuid": "<DocumentUUID of a JournalEntryPage or JournalEntry>", "name": "<non-empty>" }]`.
Entries that fail this shape are ignored. The details shown are the page text. Points used are
`system.resources.heroPoints` (or `mythicPoints` for mythic characters). In the count variant
(`heroActions.count` > 0) a draw replaces the whole hand. In the regular variant the hand must equal
the hero points, and the sheet asks the player to draw or discard.

## Character/NPC: Share Data (on the slave actor)
`shareData.data`:
```json
{ "master": "<world Actor id or null>", "health": false, "heroPoints": false, "languages": false,
  "skills": false, "spellcasting": false, "timeEvents": false, "armorRunes": false, "weaponRunes": false }
```
- `master` is an **id**. It must be a world `character`/`npc` that is not the slave, has no master itself, and
  is not a compendium document. If it is invalid, the module treats it as null and every option as false.
- Base options (any pair): `health`, `languages`, `timeEvents`.
- Character master only: `armorRunes`. Both must be characters: `heroPoints`, `skills`, `spellcasting`, `weaponRunes`.
  The module itself forces these to false only when the master is an NPC, so do not set them for an NPC slave.
- `weaponRunes` copies the runes of the master's highest-potency **invested** weapon (for example handwraps).
  A weapon counts only if it has the `invested` trait.
- `health` and `heroPoints` read their values from the master, and edits to either actor are mirrored.

## Loot actor (merchant): Better Merchant
| Path | Shape |
|---|---|
| `betterMerchant.infiniteAll` | bool. Infinite stock (quantities shown as ∞) |
| `betterMerchant.default.buy` | `{enabled: bool=true, ratio: 0–10 step 0.01 = 0.5}` |
| `betterMerchant.default.sell` | `{enabled, ratio = 1}` |
| `betterMerchant.default.service` | `{enabled, ratio = 1}` |
| `betterMerchant.filters.buy` / `.sell` | `[{id, name, enabled, ratio, filter: <compendium-browser equipment filter>}]`. Create these only in the UI |
| `betterMerchant.filters.service` | `[{id, name, enabled, ratio, level: int>=0, tag: string}]` |
| `betterMerchant.services` | array of services, see below |

Filters are tested top to bottom, then the default filter. If nothing matches, the merchant refuses.
A Treasure item that reaches the buy default is bought at least at full price (ratio = max(ratio, 1)).

Service entry (the module fills in defaults):
```json
{ "id": "<16-char id>", "name": "Healing Potion Brewing", "description": "<p>…</p>", "enabled": true,
  "img": "icons/commodities/currency/coins-plain-stack-gold.webp", "level": 0,
  "macroUUID": null, "price": {"gp": 5}, "quantity": -1, "tags": ["alchemy"] }
```
- `price` keys are `pp` `gp` `sp` `cp` `credits` `upb`, with non-negative integers.
- `quantity` -1 means unlimited.
- A disabled service is hidden from players, but the GM can still offer it.
- `macroUUID` is a Macro UUID. Only a **script** macro is run, on purchase or a free GM offer, with `actor` and
  `service` passed to it. Link only a macro the GM names. Never write macro code.

## Identify
- Actor: `identify.identified.<itemType>` (`weapon`, `armor`, `consumable`, `equipment`, `treasure`, …) =
  `[{itemSlug, itemName?, partialSlug?}]`.
  - `itemSlug` is the item slug, or the spell slug for scrolls and wands.
  - `partialSlug` is a consumable name with the grade stripped, used for "similar item" matching.
- Owned item: `identify.failed.<actorId>` = ISO date-time from the pf2e world clock.
  - The setting hint says: with `identify.delay` off the attempt resets on the next day, and with it on after 24 h.
    The tracker window deletes expired entries when the GM saves it, so stale entries can stay on items until then.
  - Remove an entry with `"flags.pf2e-toolbelt.identify.failed.-=<actorId>": null`.

## Items: Actionable
- `actionable.linked` = Macro UUID on an action, feat, equipment, consumable or spell.
  - Only script macros count.
  - Passive and crafting actions, scroll and wand consumables, and spells that come from consumables are skipped.
- Rule element `Actionable` on a **physical** item: `{"key":"Actionable","uuid":"<action or feat UUID>"}`.
  - It grants a virtual action while the item is equipped or invested.
  - Exploration and downtime actions and actions with no cost are rejected.
- Rule element `ItemCast` on a physical item (works only in a character's inventory):
  `{"key":"ItemCast","uuid":"<spell UUID>","attribute":"cha","dc":15,"max":1,"rank":1,"recharge":true,"statistic":["kineticist"],"tradition":"arcane"}`.
  - Only `key` and `uuid` are required.
  - `dc` and `max` accept resolvable strings such as `"10+@actor.level"`.
  - The source schema types `statistic` as an array of strings, while the wiki example shows a single string.
- Both rule elements keep generated `data` inside the rule. Never write `data`.
  Adding a rule element means rewriting the item's whole `system.rules` array with update-document, so
  read it first.

## ChatMessage
- `anonymous.revealed`: `true` reveals an anonymized NPC card to players.
- `targetHelper`: `{type: "area"|"damage"|"spell"|"action"|"check", targets: [TokenUUID], splashTargets: [TokenUUID],
  saveVariants: {<variantId>: {dc, statistic, basic, saves: {<tokenId>: {die, value, success, statistic, roll, modifiers, notes, private, ...}}}},
  applied: {<tokenId>: {<damageIndex>: true}}, author, item, area, expended, options, traits, private, splashIndex, isRegen}`.
  The active GM queue writes this. Treat it as read only. Also `targetHelper.cachedId`, which is internal.
- `betterChat.mergeDamage`: `{merged?, injected?, data: [...]}` and `betterChat.splitted`. These are internal to merge and inject.

## Region
- `targetHelper.skip`: `true` at creation suppresses the Template Helper popup.
- Behaviors (embedded `RegionBehavior`, `type` field):
  - `pf2e-toolbelt.effect`: `system = {uuid: <world/compendium effect Item UUID>, affects: {alliance, types: []},
    level: int|null, origin: {actor: <non-compendium Actor UUID>|null, item: <Item UUID>|null}}`.
    - Events are token enter and token exit.
    - The created effect carries `flags.pf2e-toolbelt.regions.effect = <behavior UUID>` and the origin context.
    - The module blocks deletion of that effect unless it has expired.
  - `pf2e-toolbelt.difficult-terrain`: the registered `modifyMovementCost` schema (it reads `difficulties[<action>]`)
    plus `affects` and `origin.actor`.
  - `affects.alliance` is one of `all` (default), `party`, `opposition`, `allies` or `enemies`. The last two compare against the
    origin actor (`origin.actor`, else the system template origin on the region).
  - `affects.types` is a set of actor types that can hold effects. Empty = all.

## Loot actor: Droppeth
- `droppeth.temporary: true`, `droppeth.tokenUuid: "<Scene…Token…>"`.
- Ownership is default OWNER. The actor lives in the Actor folder `__Droppeth`.
- It is deleted when its token is deleted or when its inventory becomes empty.

## Character: Character Importer
`characterImporter.data` holds the import state, and `characterImporter.code` holds the Pathbuilder JSON code (number).
Only the importer UI uses them. Do not edit them.

## Settings-held data
- `resourceTracker.worldResources` (world) and `resourceTracker.userResources` (user) are arrays of
  `{id, name, value=100, min=0, max=100, shared, step1, step2, step3, timeout (seconds, 0 = off), time}`.
- `rollTracker.sessions` and `rollTracker.encounters` are `{id: startTimestampMs}`.
- `rollTracker.session` is the current session id (unset when no session is running).
- `rollTracker.userRolls` is per user.

## Public API (`game.toolbelt.api.<tool>`, browser only)
`actionable`, `autoCover`, `betterChat`, `betterInventory`, `betterMerchant`, `droppeth`, `giveth`,
`heroActions`, `identify`, `rollTracker`, `shareData`, `targetHelper`. The signatures are in the GitHub wiki
"API" sections. The assistant cannot call them directly. It can use only the reviewed
module commands (`list-module-commands {"module":"pf2e-toolbelt"}`).
Hooks: `pf2e-toolbelt.rollSave` and `pf2e-toolbelt.rerollSave` (Target Helper).
