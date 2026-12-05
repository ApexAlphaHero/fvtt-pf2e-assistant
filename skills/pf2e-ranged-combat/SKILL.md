---
name: pf2e-ranged-combat
description: PF2e Ranged Combat (module id "pf2e-ranged-combat") automates pf2e ranged-weapon bookkeeping: reloading, Loaded/Chamber Loaded/Magazine Loaded/Jammed effects, blocking Strikes with unloaded weapons, ammunition use, thrown weapons dropped after a throw, NPC weapon/ammo mapping, Hunt Prey/Prey, Link Companion, Alchemical Shot/Crossbow, ranged feats. Use when the GM asks why a weapon "is not loaded", can't fire or can't be thrown again, to reload/unload/clear a jam, to set up an NPC's weapons and ammo, about hunted prey, or to change this module's settings.
---

# PF2e Ranged Combat (pf2e-ranged-combat)

Version read: 8.0.9. Requires `lib-wrapper` and `lib-item-select-dialog`. Confirm the installed version with
`list-modules {"activeOnly":true}` and the pf2e version with `world-info`. Several code paths depend on the pf2e
version; everything below assumes pf2e newer than 7.7 (the module's own test). On pf2e 7.7 or older, PCs use the
Advanced/Simple engines instead of pf2e sub-items, and this skill's PC notes do not apply. Long tables are in [reference.md](reference.md):
compendium effect UUIDs, macros, the list of attack checks, how the engine is picked, and the Hunt Prey rules.

## What it does in play

All automation runs in the client of the user who rolls or clicks. The module wraps `game.pf2e.Check.roll`
(attack rolls) and the character `prepareStrike`. It also adds **auxiliary action buttons** to Strikes
on character sheets: Reload, Reload Magazine, Next Chamber, Unload, Clear Jam (only when jammed), and Draw / Pick Up /
Remove (empty held stack) for thrown weapons. NPC sheets get no buttons. Users act through those buttons or through the module's macros
(compendium "Ranged Combat Macros"). Each macro picks its actor in this order: the actor of the only open
window that has one (an actor sheet), then the single controlled token, then the user's assigned character.
Most macros then open a weapon/ammo picker when more than one candidate fits.

Which ammunition engine applies:

| Actor | Engine here | Where "loaded" state lives |
|---|---|---|
| PC (`character`) | **Sub-item** (pf2e's own ammo). Always used when pf2e > 7.7 | Loaded rounds are the weapon's `system.subitems`. Capacity weapons also need Chamber Loaded; repeating weapons with reload >= 1 also need Loaded ("cocked") |
| NPC with actor flag `enableAdvancedAmmunitionSystem: true` | Advanced | Loaded / Magazine Loaded / Chamber Loaded effects with ammo data in their flags |
| Other NPCs | Simple | A Loaded effect, which is required only when `preventFireNotLoadedNPC` is true. Repeating weapons always count as loaded |

Before an attack roll, the module checks the weapon. If a weapon that uses ammunition is jammed, not loaded,
out of ammo, or has no chamber selected, or (thrown weapons, when the thrown system is on) no equipped stack
in its group has any quantity left, the roll is **cancelled with a warning**. The full list is in reference.md.
After the roll, the module consumes ammo, removes Loaded (cocked repeating) or Chamber Loaded, moves a thrown
weapon to a "dropped" stack (not for returning-rune weapons), and posts a chat line.

Features:
- **Reload / Unload / Reload Magazine / Next Chamber / Switch Ammunition / Consolidate Repeating Weapon Ammunition.**
- **Risky Reload / Jammed**: posting the Risky Reload feat to chat reloads an equipped firearm and adds "Effect: Risky Reload". If the next Strike with it is a failure or critical failure, the weapon gets Jammed. Clear it with the Clear Jam button or macro, or by deleting the effect. Unloading the weapon deletes Risky Reload.
- **Advanced Thrown Weapon System** (PCs: setting; NPCs: actor flag; weapons with a `thrown` trait and shields with `shield-throw`): drawing a weapon splits one item off the stack. A throw moves one item into a "dropped" stack of the same group. The held stack stays, possibly at quantity 0, so its damage buttons still work. Weapons with a returning rune are not moved to "dropped". Stacks in one group share `flags.pf2e-ranged-combat.groupIds`.
- **Ammunition Effects** (`ammunitionEffectsEnable`): **never used for sub-item (PC) actors**. For other actors, reloading, choosing a chamber or firing ammo that has rule elements creates an effect named "<ammo> (<weapon>)" from the Ammunition Effect compendium item. It applies to the next damage roll with that weapon and is deleted by it. While enabled, pf2e's own ammo rule handling is turned off for those actors.
- **Hunt Prey** (macro, or posting the Hunt Prey action to chat): needs the actor's Hunt Prey action, matched by compendium source or by the name "Hunt Prey". Target 1 token, or up to 2 with Double Prey or 3 with Triple Threat. It creates "Hunted Prey (names)" on the hunter and "Prey (hunter)" on each target. It adds the roll option `hunted-prey` to rolls while the user's first target is that actor's prey. It also **overwrites `system.rules`** on the Hunt Prey action and on the Hunter's Edge (Outwit/Precision/Flurry) and Masterful Hunter features.
- **Link Animal Companion** (macro): needs the Animal Companion (Ranger) feat on the actor and exactly 1 targeted token. It sets the actor flag `animalCompanionId` and gives the companion the "Ranger's Animal Companion" feat, plus "Masterful Animal Companion" if the actor has Masterful Companion.
- **Feats**: Crossbow Ace (only the legacy feat that still has rule elements, equipped crossbow) adds an effect on reload and on Hunt Prey. Crossbow Crack Shot adds an effect on the first reload each turn (any reload out of combat). Alchemical Shot (macro, or posting the feat to chat) uses a bomb on an equipped firearm or crossbow. Load/Unload Alchemical Crossbow (macros): a lesser elemental bomb gives 3 charges of +1d6 of its element. Fake Out runs when the feat is posted to chat. Sword and Pistol adds effects after one-handed hits.
- **Chat**: module messages carry `flags.pf2e-ranged-combat.actorId`. Users whose permission on that actor is below `requiredPermissionToShowMessages` do not see them.

## Data model (flag namespace `pf2e-ranged-combat`)

Effects are pf2e `effect` Items embedded on the actor. The module finds them by compendium source
(pf2e `item.sourceId`; when creating, the module writes `flags.core.sourceId`) plus a weapon id
in `flags.pf2e-ranged-combat.targetId` or `flags.pf2e.rulesSelections.weapon`. Expired effects are ignored.
**For NPCs, the "weapon id" is the id of the NPC's `melee` (attack) item.**

| Document | Key | Type / values | Meaning |
|---|---|---|---|
| NPC Actor | `enableAdvancedAmmunitionSystem` | boolean | NPC uses the Advanced engine |
| NPC Actor | `enableAdvancedThrownWeaponSystem` | boolean | NPC uses the thrown-weapon system |
| Actor that ran Link Animal Companion | `animalCompanionId` | world Actor id | Linked companion |
| NPC `melee` Item | `weaponId` | id of a `weapon` Item on the same actor | Attack mapped to an inventory weapon (falls back to pf2e `flags.pf2e.linkedWeapon`) |
| NPC `melee` Item | `ammunitionId` | id of an `ammo` (or bomb-type `weapon`) Item | Attack's selected ammo |
| PC `weapon` Item, except non-repeating reload-0 weapons | `ammunitionId` | id of an `ammo`/`weapon` Item | Ammo used by the next reload. Non-repeating reload-0 weapons use pf2e `system.selectedAmmoId` instead |
| `weapon`/`shield` Item | `groupIds` | string[] of Item ids | Stacks of one thrown weapon |
| Per-weapon effects (Loaded, Chamber Loaded, Jammed, Magazine Loaded, Ammunition Effect, Alchemical Shot, Loaded Bomb, Crossbow Ace/Crack Shot, Risky Reload) | `targetId` | weapon Item id (PCs) or `melee` Item id (NPCs) | Weapon the effect belongs to; the same id is in `flags.pf2e.rulesSelections.weapon` |
| Loaded (Advanced, capacity or double-barrel, i.e. capacity > 1) | `originalName`, `originalDescription`, `capacity`, `loadedChambers`, `ammunition[]` of `{id,sourceId,name,img,quantity}` | | Rounds loaded |
| Loaded (Advanced, single shot) | `ammunition` `{id,sourceId,name,img}` | | Loaded round |
| Loaded (Simple, capacity/double barrel) | `name`, `capacity`, `loadedChambers` | string, number, number | Rounds loaded |
| Magazine Loaded (Advanced) | `name`, `capacity`, `remaining`, `ammunitionName`, `ammunitionImg`, `ammunitionItemId`, `ammunitionSourceId` | | Magazine state |
| Chamber Loaded (Advanced), Ammunition Effect | `ammunition` `{name,img,id,sourceId}` | | Ammo in use |
| Loaded Bomb | `bombItemId`, `bombSourceId`, `bombName`, `bombCharges` (0-3), `bombMaxCharges` (3), `effectName` | | Alchemical Crossbow |
| Crossbow Ace / Crack Shot / Alchemical Shot effects | `fired` | boolean | Set true on the first shot; a second shot or a damage roll with that weapon deletes the effect |
| Crossbow Crack Shot feat | `reloadedThisTurn` | boolean | Reset to false at the start of the actor's turn |
| Fake Out feat | `hasDoneDamage` | object: target actor signature -> weapon id[] | Deleted at the start of the actor's turn |
| Hunted Prey effect | `targetIds` | string[] of Token ids | Prey tokens (also TokenMark rules with slug `hunted-prey` and the token UUID) |
| Prey effect (on the target) | `sourceEffectId`, `hunter-signature` | | Deleted when its Hunted Prey effect is deleted |
| Ranger's / Masterful Animal Companion feat | `master-id`, `master-signature`, `hunters-edge` (Ranger's only) | | Companion link |
| Sword and Pistol effects | `targetId` | Token UUID | Target of the bonus |
| ChatMessage | `actorId` | Actor id | Visibility filtering |

## Settings (read current values with `get-settings {"module":"pf2e-ranged-combat"}`; never assume)

| Key | Scope | Type / choices | Effect |
|---|---|---|---|
| `postActionToChat` | world | 0 None, 1 Simple, 2 Full (default 1) | What actions post to chat. 0 also suppresses every simple module message, including ammo lines |
| `postAmmunitionToChat` | world | 0 None, 1 Simple, 2 Full (default 1) | What firing posts. Full posts the ammo item only for ammo above level 0, otherwise a simple line |
| `requiredPermissionToShowMessages` | world | 0 None, 1 Limited, 2 Observer, 3 Owner (default 0) | Hides module messages from users below this permission on the actor |
| `preventFireNotLoadedNPC` | world | bool (default false) | Simple-engine NPCs need a Loaded effect to fire reload >= 1 weapons |
| `requireAmmunitionNPC` | world | bool (default false) | Simple-engine NPCs need real ammo; when false, a fake round is used |
| `ammunitionEffectsEnable` | world | bool (default true) | Module ammo effects replace pf2e's (non-PCs only here) |
| `advancedThrownWeaponSystemPlayer` | world | bool (default true) | Thrown-weapon system for PCs |
| `fakeOutDC` | world | 15, 20, 0 (default 15) | Fake Out DC; 0 sets no DC, so the Strike uses its normal target |
| `fakeOutFireWeapon` | world | bool (default false) | Fake Out actually fires (consumes) the weapon's shot |
| `ammunitionEffectsWarningLevel` | client | 0 None, 1 Simple, 2 Full (default 2) | Per-user ammo-effect mismatch warning level |
| `hideTokenIcons` | client | bool (default false) | Per-user: per-weapon effects that user's client creates hide their token icon |
| `preventFireNotLoaded`, `advancedAmmunitionSystemPlayer` | world | bool | Hidden on pf2e > 7.7 and **ignored for PCs**: the sub-item engine always enforces loading. Do not change them to fix PC behaviour |
| `schemaVersion` (world), `doNotShowWarningAgain` (client) | internal | | Do not touch |

Changing a client-scope setting with `set-setting` affects only the GM's own client. Tell the GM that
players set their own values in Configure Settings. The README's setting list and defaults are out of date;
this table follows the source.

## Inspect

- Who is involved: `get-selection {}`, `find-actors {"query":"Ranger"}`.
- Effects and weapons: `get-actor {"actor":"<uuid or name>","includeItems":true}`. Look for effects named
  "Loaded (Weapon)", "Chamber Loaded (Weapon)", "Magazine Loaded (Weapon) (n/m)", "Jammed (Weapon)", "Hunted Prey (...)", "Prey (...)".
- One effect: `get-document-raw {"uuid":"Actor.<id>.Item.<effectId>","path":"flags.pf2e-ranged-combat"}`.
  To see which weapon it belongs to, use path `flags.pf2e.rulesSelections.weapon`. To see which effect it is, use paths
  `_stats.compendiumSource` and `flags.core.sourceId` and compare them with the UUIDs in reference.md.
- NPC configuration: `get-document-raw {"uuid":"Actor.<id>","path":"flags.pf2e-ranged-combat"}`, then for each
  attack `get-document-raw {"uuid":"Actor.<id>.Item.<meleeId>","path":"flags.pf2e-ranged-combat"}`.
- PC loaded rounds: `get-document-raw {"uuid":"Actor.<id>.Item.<weaponId>","path":"system.subitems"}`.
  For the selected ammo, use paths `flags.pf2e-ranged-combat.ammunitionId` and `system.selectedAmmoId`.
- Thrown groups: `get-document-raw {"uuid":"Actor.<id>.Item.<weaponId>","path":"flags.pf2e-ranged-combat.groupIds"}`.
- Unlinked NPC tokens: `list-placeables {"type":"tokens","query":"<name>"}` gives token UUIDs. Then
  `get-document-raw {"uuid":"Scene.<sceneId>.Token.<tokenId>","path":"delta"}` shows the token's own overrides
  (flags, effects, items); they win over the base actor's.

Diagnosing "can't fire": check, in this order, for a Jammed effect, then the loaded state (the
engine table above), then a Chamber Loaded effect (capacity weapons), then the `ammunitionId` and ammo
quantity, then thrown stacks. Explain which check failed.

## Change

Prefer telling the GM or player to use the module's UI (sheet Strike buttons or macros). The UI also
keeps ammo counts, chat and feat effects in step. Use the tools for setup and repairs:

- Setting: `set-setting {"module":"pf2e-ranged-combat","key":"preventFireNotLoadedNPC","value":true,"reason":"Make NPCs reload crossbows"}`.
- Enable the advanced systems for an NPC (this is what the NPC Weapon Configuration dialog saves):
  `update-document {"uuid":"Actor.<npcId>","changes":{"flags.pf2e-ranged-combat.enableAdvancedAmmunitionSystem":true,"flags.pf2e-ranged-combat.enableAdvancedThrownWeaponSystem":true},"reason":"Enable ranged-combat ammo tracking for this NPC"}`.
- Map an NPC attack to an inventory weapon and ammo:
  `update-document {"uuid":"Actor.<npcId>.Item.<meleeId>","changes":{"flags.pf2e-ranged-combat.weaponId":"<weaponItemId>","flags.pf2e-ranged-combat.ammunitionId":"<ammoItemId>"},"reason":"Map Crossbow attack to inventory crossbow and bolts"}`.
  To unmap, use `{"flags.pf2e-ranged-combat.-=weaponId":null}` (or `-=ammunitionId`). The ammo must be on the same
  actor and not stowed. If the attack is mapped to a weapon, the ammo must be compatible with that weapon (pf2e
  ammo compatibility). If not, repeating attacks need ammo with `system.uses.max > 1`, other attacks ammo with
  `system.uses.max == 1` (or a weapon usable as ammo), with quantity > 0. The dialog offers ammo only for ranged
  attacks with a `reload-` trait. Without `ammunitionId`, the Simple engine picks the first compatible ammo.
  For unlinked tokens, a token-level override in the token's `delta` wins over the base actor.
- Set which ammo a PC's weapon loads next (repeating weapons, or reload not 0):
  `update-document {"uuid":"Actor.<id>.Item.<weaponId>","changes":{"flags.pf2e-ranged-combat.ammunitionId":"<ammoItemId>"},"reason":"..."}`.
  For non-repeating reload-0 weapons, set `system.selectedAmmoId` instead. The ammo must be a non-stowed item pf2e
  accepts as ammo for that weapon.
- Clear a jam, or remove Loaded, Chamber Loaded, Hunted Prey, etc.:
  `delete-document {"uuid":"Actor.<id>.Item.<effectId>","reason":"Clear jam on Arquebus"}`.
  Deleting Hunted Prey also deletes the linked Prey effects. Each prey actor's primary updater (its active owner, else
  the GM) does this, and only for tokens on the scene that client is viewing. Check the prey afterwards with `get-actor`.
- Mark a single-shot NPC weapon as loaded without the macro (Simple engine only):
  1. `get-document-raw {"uuid":"Compendium.pf2e-ranged-combat.effects.Item.nEqdxZMAHlYVXI0Z"}` to read the source.
  2. `create-document {"documentName":"Item","parent":"Actor.<npcId>","data":{"name":"Loaded (<attack name>)","type":"effect","img":"<img from source>","system":{...source system, with "rules":[]},"_stats":{"compendiumSource":"Compendium.pf2e-ranged-combat.effects.Item.nEqdxZMAHlYVXI0Z"},"flags":{"core":{"sourceId":"Compendium.pf2e-ranged-combat.effects.Item.nEqdxZMAHlYVXI0Z"},"pf2e":{"rulesSelections":{"weapon":"<meleeId>"}},"pf2e-ranged-combat":{"targetId":"<meleeId>"}}},"reason":"Mark NPC crossbow loaded"}`.
  3. Verify with `get-document-raw` using paths `_stats.compendiumSource` and `flags.core.sourceId`. Always remove the
     ChoiceSet rule (the source's only rule): if it is left in, a picker opens.
  This only matters when `preventFireNotLoadedNPC` is true. For Advanced-engine NPCs and for capacity, double-barrel or
  repeating weapons, a Loaded effect also needs the ammo flags from the data-model table: use the Reload macro instead.
- Jam a weapon by hand (any engine; Jammed carries no ammo data): the same create-document pattern with the Jammed UUID
  `Compendium.pf2e-ranged-combat.effects.Item.gWyiBrwEyHTvua6t`, name "Jammed (<weapon name>)", and the weapon id
  (PCs: the `weapon` Item id; NPCs: the `melee` Item id) in both `targetId` and `rulesSelections.weapon`.
- Do NOT hand-edit PC `system.subitems`, magazine `remaining`, or capacity `ammunition[]` arrays. Use Reload/Unload
  in the UI; manual edits can desync ammo counts and inventory.
- Only the module's UI can do these: Hunt Prey (macro or posting the action to chat; reads the user's targets),
  Link Animal Companion (macro; reads the user's single target), Alchemical Shot (macro or posting the feat),
  Risky Reload and Fake Out (posting the feat), Load/Unload Alchemical Crossbow and Consolidate Repeating Weapon
  Ammunition (macros). They pick the actor on the user's client and may open pickers or dialogs.

## Module commands

None. The public API `game.pf2eRangedCombat` (`reload`, `unload`, `clearJam`, `switchAmmunition`, `nextChamber`,
`reloadMagazine`, `consolidateRepeatingWeaponAmmunition`, `huntPrey`, `linkCompanion`, `loadAlchemicalCrossbow`,
`unloadAlchemicalCrossbow`, `alchemicalShot`, `npcWeaponConfiguration`) takes no arguments. Each function acts on the
calling client's open sheet, controlled token, assigned character or targets, and may open pickers or dialogs. To run one, ask the GM or player to
run the matching macro from the "Ranged Combat Macros" compendium, or to click the sheet button.

## Pitfalls

- On pf2e > 7.7, PCs always use pf2e's own sub-item ammo. The README's "Advanced Ammunition System (Player)" and "Prevent
  Firing Weapon if not Loaded" settings are hidden and have no effect on PCs. Ammunition Effects are off for PCs.
- The compendium macros **"Fully Reload"** (`fullyReload()`) and **"Reload NPCs"** (`reloadNPCs()`) call functions that
  do not exist in 8.0.9, so they throw an error. Do not recommend them. Reload NPCs one at a time with Reload while the token is selected.
- A blocked attack is cancelled in the roller's client with a notification, or with a warning dialog until that
  user clicks "Do not show again". Nothing is written to the world, so check the effects to explain why.
- The module ignores effects with no compendium source (`_stats.compendiumSource` / `flags.core.sourceId`), such as
  hand-made copies, and effects that are expired.
- NPC effects target the `melee` item id, not the inventory `weapon` id.
- Hunt Prey stores token ids, so prey is per token, and the Prey effects are only made for tokens on a scene being viewed.
- Hunt Prey rewrites the rules on the actor's Hunt Prey / Hunter's Edge / Masterful Hunter items; custom edits there are lost.
- Crossbow Crack Shot: the module sets the feat's own `system.rules` to `[]` on the first reload of a turn; its bonuses
  live on the "Effect: Crossbow Crack Shot" effect instead.
- Prey effects are created by the target actor's pf2e primary updater, and only for tokens on the scene that client is viewing.
- Precision tracking only advances while a combat is active.
- Enabling or disabling the module needs a world reload (libWrapper patches are applied at init). Setting changes
  take effect on the next roll or action without a reload.
- Foundry v14: the changelog says 8.0.4 fixed v14 errors; 8.0.9 marks v14 as verified and was released for pf2e 8.7.0.

Source: https://github.com/JDCalvert/FVTT-PF2e-Ranged-Combat, tag 8.0.9 (commit 9719d388264721e4afd1d5eac453395901f00393).
