---
name: pf2e-toolbelt
description: PF2e Toolbelt (pf2e-toolbelt) is a bundle of about 20 optional pf2e features, each turned on by its own setting. They include Target Helper (save and damage rows on chat cards), Auto Cover, Hero Actions (the Hero Point Deck), Share Data (minions and eidolons), Better Merchant, Identify tracker, Droppeth, Giveth, ARP runes, Anonymous NPC cards and Roll Tracker, plus the Add Effect and Difficult Terrain region behaviors. Use when the GM names Toolbelt or one of these features, or wants to enable, inspect or debug one.
---

# PF2e Toolbelt (pf2e-toolbelt) 3.62.0, Foundry v14, pf2e 8.7

Toolbelt is a set of separate "tools". Each one has its own settings group and flag
namespace. The module needs `lib-wrapper`. Most tools are **off by default** and do nothing
until their setting is turned on. If the GM asks why a feature does nothing, read
the settings first.

Tool keys (used in setting keys, flag paths and the API):
`actionable`, `anonymous`, `arp`, `autoCover`, `betterSheet`, `betterChat`,
`betterEffectsPanel`, `betterInventory`, `betterMerchant`, `betterMovement`, `betterTool`,
`betterTrade`, `characterImporter`, `conditionManager`, `droppeth`, `giveth`,
`heroActions`, `identify`, `resourceTracker`, `rollTracker`, `unided`, `shareData`,
`targetHelper`. The wiki also documents `Underground` and the source has `perception`.
Both are **commented out in 3.62.0**, so they do not exist: never offer them.

## What it does in play (short)

- **Target Helper**: adds target rows to save, damage, spell, action and prompt messages.
  Players roll saves inline, with no extra chat card. Damage can be applied per target,
  splash targets are handled, and the GM gets a "Roll NPC Saves" button. When a region
  with a system origin is placed, it pops up a "Template Helper" target picker
  (hold Ctrl to skip it). All updates go through the **active GM**, so a GM must be online.
- **Auto Cover**: a 3D cover calculation (walls and creatures) for attack rolls and for Hide,
  Sneak and Avoid Notice. Area Reflex saves get a manual "Override Cover" select in the
  check-modifiers dialog. Nothing is saved: cover is computed at roll time.
  Each wall can carry its own cover mode and level (see the data model).
- **Hero Actions**: the Hero Point Deck on the character sheet: draw, discard, use,
  send to chat and trade. Mythic characters use Mythic Points.
- **Share Data**: links a "slave" actor to a "master" actor. It can share HP, hero points,
  languages, skills, spellcasting, armor and weapon runes, and turn and initiative events.
- **Better Merchant**: on a merchant (a loot actor with sheet type Merchant) it adds
  buy, sell and service filters with price ratios, infinite stock, services (which can run
  a macro), a Sell Items window, a Buy Item button, and an "Add To Merchant" button in the compendium browser
  that adds filtered items or turns filtered spells into scrolls.
  It needs a GM online.
- **Identify**: a GM "Item Identification Tracker" window. It remembers which items each
  character has identified, and failed attempts per day (or 24 h). Players can send identify requests.
- **Droppeth**: drag a physical item onto the canvas to drop it. The module creates a temporary
  loot actor and token (actors go in the folder `__Droppeth`). Dropping onto a token offers
  give or drop. It bypasses the system trade. A GM must be online. There is no keybind (the setting hint is stale).
- **Giveth**: players can drop effects or conditions onto tokens they do not own (allies, or all).
- **ARP** (Automatic Rune Progression): during data prep it adds fundamental runes (and Starfinder
  item grades) by actor level. Nothing is written to the items. Do not combine it with the system ABP variant.
- **Anonymous**: hides NPC action and spell cards from players. The GM can reveal one from
  the chat context menu.
- **Actionable**: a Use button on all actions, macros linked to actions, items and spells,
  and two rule elements, `Actionable` (virtual actions) and `ItemCast` (virtual spellcasting from items).
- **Better Chat**: Merge and Inject buttons on damage messages, and a damage-luck indicator.
- **Better Inventory**: weightless coins, no Bulk for dropped items, a split stack button, a merge stacks button,
  and an improvised weapon button.
- **Better Sheet / Effects Panel / Movement / Tool / Trade**: small UI helpers. They are sort
  buttons, retrain feats, show the avatar to players, party-alliance actors as Observed, Shift+Right-click
  to clear effect badges, GM teleport tokens (keybind), a keybind that deletes the region under the cursor, and invert trade.
- **Condition Manager**: hold its keybind while dropping a condition to turn it into an
  effect+condition with a duration. Done only in the UI.
- **Resource Tracker**: a widget of counters per user or shared with everyone. **Roll Tracker**: dice statistics
  per user, actor, session and encounter. **Unided**: copies the item image to the unidentified image.
- **Character Importer**: a step-by-step Pathbuilder import on the character sheet. Done only in the UI.
- **Region behaviors** `pf2e-toolbelt.effect` (Add Effect) and `pf2e-toolbelt.difficult-terrain`:
  always available, with no setting.

## Settings

Setting keys are `<toolKey>.<setting>` in the namespace `pf2e-toolbelt`. For example,
`targetHelper.enabled` and `autoCover.coverEnabled`. The full list with types, choices and
reload flags is in [settings.md](settings.md). **Always read the current values first:**

```
get-settings {"module": "pf2e-toolbelt"}
```

The feature switches that matter most (world scope unless marked):

| Feature | Setting key | Values |
|---|---|---|
| Target Helper | `targetHelper.enabled` (reload) | bool |
| Auto Cover | `autoCover.coverEnabled` | `disabled` `manual` `both` `wall` `creature` |
| Hero Actions | `heroActions.enabled`, `heroActions.table`, `heroActions.count` | bool, RollTable UUID, int (0 = one action per point) |
| Share Data | `shareData.enabled` (reload) | bool |
| Better Merchant | `betterMerchant.enabled` | bool |
| Identify | `identify.enabled` | bool |
| Droppeth | `droppeth.enabled` | bool |
| Giveth | `giveth.effect` | `disabled` `ally` `all` |
| ARP | `arp.enabled` (reload) | bool |
| Anonymous | `anonymous.action`, `anonymous.spell` (reload) | bool |
| Roll Tracker | `rollTracker.enabled` (reload) | bool |
| Resource Tracker | `resourceTracker.enabled` (reload) | bool |
| Character Importer | `characterImporter.enabled` | `disabled` `gm` `all` |

Change one with set-setting (the GM approves it):

```
set-setting {"module":"pf2e-toolbelt","key":"autoCover.coverEnabled","value":"both",
  "reason":"Turn on Toolbelt Auto Cover for walls and creatures"}
```

After you change a setting marked "reload", tell the GM that every client must reload (F5).
User-scope settings (for example `targetHelper.template`, `betterChat.merge`,
`conditionManager.enabled`) only change **the GM's own client** when set through set-setting.
Each player turns their own on in Configure Settings.

## Data model (flags)

All flags are under `flags.pf2e-toolbelt.<toolKey>.*`. The exact shapes are in
[data-model.md](data-model.md). The ones you will touch:

| Document | Path | Meaning |
|---|---|---|
| Wall | `flags.pf2e-toolbelt.autoCover.mode` | `default` \| `none` \| `normal` (the per-wall override; "move" exists only as the world default) |
| Wall | `flags.pf2e-toolbelt.autoCover.level` | `default` \| `lesser` \| `standard` \| `greater` |
| Character | `flags.pf2e-toolbelt.heroActions.actions` | `[{uuid, name}]` hero actions in hand |
| Character/NPC (world) | `flags.pf2e-toolbelt.shareData.data` | `{master: <world Actor id>, health, heroPoints, languages, skills, spellcasting, armorRunes, weaponRunes, timeEvents}` |
| Loot (merchant) | `flags.pf2e-toolbelt.betterMerchant.{infiniteAll, services, filters.<buy\|sell\|service>, default.<buy\|sell\|service>}` | merchant config |
| Actor | `flags.pf2e-toolbelt.identify.identified.<itemType>` | `[{itemSlug, itemName?, partialSlug?}]` |
| Owned Item | `flags.pf2e-toolbelt.identify.failed.<actorId>` | ISO world-time string of the failed attempt |
| Action/Feat/Equipment/Consumable/Spell | `flags.pf2e-toolbelt.actionable.linked` | UUID of a **script** Macro |
| ChatMessage | `flags.pf2e-toolbelt.anonymous.revealed` | `true` = revealed to players |
| ChatMessage | `flags.pf2e-toolbelt.targetHelper.*` | target rows and save results (read only) |
| Region | `flags.pf2e-toolbelt.targetHelper.skip` | `true` = no Template Helper popup when created |
| Effect Item | `flags.pf2e-toolbelt.regions.effect` | UUID of the Add Effect behavior that created it |
| Loot (droppeth) | `flags.pf2e-toolbelt.droppeth.{temporary, tokenUuid}` | marks a drop pile |

The module's world data that is not on documents lives in hidden settings, which you can read with get-settings:
`resourceTracker.worldResources`, `rollTracker.sessions`, `rollTracker.encounters`,
`rollTracker.session`, `rollTracker.paused`.

## Inspect

- Module present: `list-modules {"activeOnly": true}` → `pf2e-toolbelt` 3.62.0 and `lib-wrapper`.
- One tool's flags: `get-document-raw {"uuid":"Actor.abc","path":"flags.pf2e-toolbelt"}`.
  Narrow it with `"path":"flags.pf2e-toolbelt.heroActions"`.
- Walls with a cover override: `list-placeables {"type":"walls","flag":"pf2e-toolbelt"}`, then
  `get-document-raw {"uuid":"Scene.x.Wall.y","path":"flags.pf2e-toolbelt.autoCover"}`.
- Toolbelt regions: `list-placeables {"type":"regions"}`, then read the region
  (`get-document-raw {"uuid":"Scene.x.Region.y","path":"behaviors"}`) and look for
  `type` `pf2e-toolbelt.effect` / `pf2e-toolbelt.difficult-terrain`.
- Share links: read `flags.pf2e-toolbelt.shareData.data` on the slave. `master` is a world
  Actor **id** (not a UUID). Resolve it with `get-document {"uuid":"Actor.<id>"}`.
- Hero deck table: `heroActions.table` (empty means the module falls back to a world copy of the
  system table, then to `Compendium.pf2e.rollable-tables.RollTable.zgZoI7h0XjjJrrNK`).
- Target Helper results on a message: `get-document-raw {"uuid":"ChatMessage.id","path":"flags.pf2e-toolbelt.targetHelper"}`.
  `targets` and `splashTargets` are Token UUIDs. `saveVariants.<variant>.saves.<tokenId>` hold
  `{die, value, success, statistic, ...}`. `applied.<tokenId>` records which damage buttons were used.
- ARP runes and Share Data bonuses are **prepared data only**. get-actor shows them and
  get-document-raw does not.

## Change

**Per-wall cover** (Auto Cover). Leave out a key or set `default` to use the world defaults:
```
update-document {"uuid":"Scene.s.Wall.w","changes":{"flags.pf2e-toolbelt.autoCover.mode":"none"},
  "reason":"Low wall: never gives cover"}
update-document {"uuid":"Scene.s.Wall.w","changes":{"flags.pf2e-toolbelt.autoCover.mode":"normal",
  "flags.pf2e-toolbelt.autoCover.level":"greater"},"reason":"Arrow slit: greater cover"}
```

**Share Data link**. `shareData.enabled` must be on. Both actors must be world (not compendium)
`character`/`npc` actors, and the master must not be the slave itself. A master cannot itself have a
master, and an actor that already has slaves cannot become a slave.
`heroPoints`, `skills`, `spellcasting` and `weaponRunes` are only offered when both actors are characters, and
`armorRunes` only with a character master: set them only in those cases. The module forces every option to
false when the master is invalid, and forces the character-only options to false when the master is an NPC.
```
update-document {"uuid":"Actor.<slaveId>","changes":{"flags.pf2e-toolbelt.shareData.data":
  {"master":"<masterId>","health":true,"languages":true,"timeEvents":true}},
  "reason":"Share HP, languages and turn events with the master"}
```
Unlink: `{"flags.pf2e-toolbelt.shareData.-=data": null}`. The sheet's header "Share" button
does the same thing for the GM.

**Add Effect region behavior**. Create it on a Region:
```
create-document {"documentName":"RegionBehavior","parent":"Scene.s.Region.r","data":{
  "name":"Fog: Concealed","type":"pf2e-toolbelt.effect","system":{
    "uuid":"Compendium.pf2e.other-effects.Item.<id>",
    "affects":{"alliance":"all","types":[]},"level":null,"origin":{}}},
  "reason":"Apply the effect to tokens inside this region"}
```
- If create-document refuses a `RegionBehavior` with a Region parent, tell the GM to add the
  "Add Effect" behavior in the Region config's Behaviors tab instead.
- `system.uuid` must be a world or compendium Item of type `effect` (not an embedded item).
- `affects.alliance` is one of `all` (default) `party` `opposition` `allies` `enemies`. `allies` and `enemies` need an
  origin actor: `origin.actor` (an Actor UUID that is not in a compendium), else the system template origin
  on the region, else the actor part of an `origin.item` that starts with `Actor.`. Without one, nobody is affected.
- `affects.types` is a list of actor types such as `character` or `npc`. Empty means all.
- `level` is an optional positive integer that overrides the effect level. `origin.item` is an optional Item UUID.
- The effect is added on token enter and removed on exit, and only the active GM processes it.

**Toolbelt Difficult Terrain** (`pf2e-toolbelt.difficult-terrain`) extends the registered
`modifyMovementCost` behavior type and adds `system.affects` and `system.origin.actor` (same rules as
above). The module reads `system.difficulties[<movement action>]` (1 or null = no effect). Before you
create one, read an existing `modifyMovementCost` behavior with get-document-raw (`"path":"behaviors"`
on its Region) and copy its `system` shape. Do not guess the difficulty fields.

**Skip the Template Helper popup** on a region you create: add `"flags":{"pf2e-toolbelt":{"targetHelper":{"skip":true}}}`
to the Region data.

**Reveal an anonymized NPC card**:
`update-document {"uuid":"ChatMessage.id","changes":{"flags.pf2e-toolbelt.anonymous.revealed":true},"reason":"Reveal spell to players"}`.

**Merchant**:
- Infinite stock: `{"flags.pf2e-toolbelt.betterMerchant.infiniteAll": true}`.
- Default ratios: `{"flags.pf2e-toolbelt.betterMerchant.default.buy": {"enabled": true, "ratio": 0.5}}`.
  Ratios run from 0 to 10 in steps of 0.01. The buy default is 0.5, the sell and service defaults are 1.
  Disabling a default filter means the merchant refuses anything that no other filter matches.
- Do **not** write item filters by hand (`filters.buy`, `filters.sell`). They hold compendium-browser
  filter data and are created from the browser's "Create Filter" button. You may flip
  `enabled` or `ratio` on an existing entry if you rewrite the whole array unchanged otherwise.
- Services: see [data-model.md](data-model.md). Always rewrite the whole `services` array.
  A service with `macroUUID` runs that macro on purchase: only link macros the GM names.

**Hero actions by hand**: write the whole array, for example
`{"flags.pf2e-toolbelt.heroActions.actions":[{"uuid":"Compendium.pf2e.journals.JournalEntry.BSp4LUSaOmUyjBko.JournalEntryPage.<id>","name":"<page name>"}]}`.
Prefer the module commands below, because they draw from the deck table, spend points and post to chat.

**Identify**: mark a failed attempt as cleared with
`{"flags.pf2e-toolbelt.identify.failed.-=<actorId>": null}` on the owned item. Identifying the item itself is
the system field `system.identification.status: "identified"`. The tracker's Auto, Update and Reset
buttons exist only in its UI.

**Actionable macro link**: `{"flags.pf2e-toolbelt.actionable.linked": "Macro.<id>"}` on an owned or world
action, feat, equipment, consumable or spell. It must be a script macro. For actions and feats the sheet also
clears `system.selfEffect`, so set `"system.selfEffect": null` in the same update. Passive actions, crafting
actions, scrolls and wands are ignored. The setting `actionable.action`, `actionable.item` or `actionable.spell` must be on.
A linked spell macro **replaces** casting, and the macro must call `cast()`. Only link macros the GM chooses.

**Roll Tracker pause**: `set-setting {"module":"pf2e-toolbelt","key":"rollTracker.paused","value":true,...}`.
For sessions, use the commands below rather than writing `rollTracker.session` and `sessions` directly.

## Module commands

`list-module-commands {"module":"pf2e-toolbelt"}` shows which commands the GM has installed. The proposed
ones are:
- `hero-actions-status {actor}` and `draw-hero-actions {actor}`
- `use-hero-action {actor, action}` and `discard-hero-actions {actor, actions}`
- `calculate-cover {origin, target}` (tokens on the scene the GM is viewing)
- `droppeth-item {item, x, y, quantity?}`. `quantity` applies only to an item owned by an actor (it is
  moved out of that inventory). A world or compendium item is copied whole, so leave `quantity` out.
- `merchant-buy-quote {merchant, items}`. Prices are for each item's whole stack.
- `start-roll-session`, `end-roll-session` and `delete-roll-records {days}`. delete-roll-records cannot be
  undone and also ends the current session. Confirm with the GM before you run it.

If a command is missing, do it with the generic tools or explain the UI path.

## Pitfalls

- **A GM must be online and active** for Target Helper, Droppeth, Giveth, Better Merchant, the
  Add Effect behavior, and a player's hero-action draw when the deck table has no formula or draws
  without replacement and the player does not own the table. The module routes these through the active GM.
- Settings marked reload in settings.md are read only at `init`. Changing them without a reload does nothing.
- Add Effect effects are **locked**. Deleting one fails unless it has expired or
  has no `flags.pf2e-toolbelt.regions.effect`, and delete-document cannot pass `forceDelete`. Move the token
  out of the region (token exit removes it while a GM is active). Otherwise first remove the lock with
  `update-document {"uuid":"Actor.a.Item.e","changes":{"flags.pf2e-toolbelt.regions.-=effect":null},"reason":"..."}`,
  then delete-document the effect. Never tell anyone to use the browser console.
- `shareData.data.master` is an Actor **id**, resolved with `game.actors.get`, so it is always a world actor.
  Damage undo on a slave is blocked (a warning is shown).
- Auto Cover tests walls only on the **currently viewed** scene and uses level ranges for wall height.
  Spread settings above 0 can multiply the number of tests by up to 64 for each wall edge.
- Droppeth deletes the loot actor when its token is deleted or when the pile becomes empty. Never delete a
  `__Droppeth` actor's token unless the GM agrees to losing the items.
- Roll Tracker records nothing while only one user is logged in.
- Anonymous hides only cards from actors that no player owns. `anonymous.traits`: `disabled` hides
  all traits, `all` shows them all, and `blacklist` shows them all except curse, disease, fortune,
  incapacitation, misfortune and mythic.
- ARP: tell the GM to disable the system "Automatic Bonus Progression" variant. When a shield rune changes,
  shield HP does not rescale.
- Target Helper message flags are written by an active-GM queue. Do not hand-edit them. Use the chat buttons.
- Only the module's UI can do these: Identification Tracker actions, Character Importer, Condition Manager,
  Resource Tracker editing, merchant filter creation, the hero action trade dialog, Template Helper and teleport.
- `ItemCast` and `Actionable` rule elements keep generated `data` inside the rule. Never edit that `data` key.
  More detail is in [data-model.md](data-model.md).
- `betterTrade.invertTrade` is player-only and does not appear in the GM's get-settings.

Source: https://github.com/reonZ/pf2e-toolbelt at tag `3.62.0` (commit 7baa0de9), and the GitHub wiki (commit d0d0b930).
