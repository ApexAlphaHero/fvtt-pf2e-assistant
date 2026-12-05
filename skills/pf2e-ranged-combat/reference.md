# PF2e Ranged Combat 8.0.9: reference tables

Linked from SKILL.md. All facts are from the module source at tag 8.0.9.

## Compendium effects and feats (pack `pf2e-ranged-combat.effects` / `.feats`)

The module matches effects by compendium source (pf2e `item.sourceId`). Use these UUIDs as `_stats.compendiumSource`
and `flags.core.sourceId` when creating a copy, and to recognise effects in `get-document-raw` output.
"until turn end" effects get a 1-round duration instead when the actor has no token in combat.

| Name | UUID | Duration | Created by |
|---|---|---|---|
| Loaded | `Compendium.pf2e-ranged-combat.effects.Item.nEqdxZMAHlYVXI0Z` | unlimited | Reload (single-shot/capacity weapons on NPCs; "cocked" repeating weapons with reload >= 1 on everyone) |
| Chamber Loaded | `Compendium.pf2e-ranged-combat.effects.Item.3KT0VeuCOTy5K0lS` | unlimited | Next Chamber / Reload on capacity weapons |
| Magazine Loaded | `Compendium.pf2e-ranged-combat.effects.Item.vKeDaHOu3bGKSk6b` | unlimited | Reload Magazine (Advanced-engine NPCs) |
| Jammed | `Compendium.pf2e-ranged-combat.effects.Item.gWyiBrwEyHTvua6t` | unlimited | Failed Strike after Risky Reload |
| Ammunition Effect | `Compendium.pf2e-ranged-combat.effects.Item.FmD8SBZdehiClhx7` | until turn end | Reload, Next Chamber or firing with ammo that has rule elements (non-sub-item actors, `ammunitionEffectsEnable` on). Named "<ammo> (<weapon>)"; flag `ammunition` `{name,img,id,sourceId}`; deleted by the next damage roll |
| Effect: Risky Reload | `Compendium.pf2e-ranged-combat.effects.Item.OoPaU2jwi1RUYWUt` | until turn end | Posting the Risky Reload feat to chat (equipped firearm); deleted by the next Strike or by Unload |
| Effect: Crossbow Ace | `Compendium.pf2e-ranged-combat.effects.Item.zP0vPd14V5OG9ZFv` | 1 round (to turn end) | Reload of an equipped crossbow, or Hunt Prey, with the legacy Crossbow Ace feat (feat that still has rule elements) |
| Effect: Crossbow Crack Shot | `Compendium.pf2e-ranged-combat.effects.Item.hG9i3aOBDZ9Bq9yi` | unlimited | First reload of the turn (any reload out of combat) with the Crossbow Crack Shot feat |
| Alchemical Shot | `Compendium.pf2e-ranged-combat.effects.Item.IYcN1TxztAmnKXi4` | until turn end | Alchemical Shot macro or posting the feat; uses one bomb |
| Loaded Bomb | `Compendium.pf2e-ranged-combat.effects.Item.cA9sBCFAxY2EJgrC` | unlimited | Load Alchemical Crossbow macro; named "Loaded Bomb (<bomb>) (n/3)" |
| Hunted Prey | `Compendium.pf2e-ranged-combat.effects.Item.rdLADYwOByj8AZ7r` | unlimited | Hunt Prey macro, or posting the Hunt Prey action to chat |
| Prey | `Compendium.pf2e-ranged-combat.effects.Item.mVYwtEeIaI6AW9jK` | unlimited | Automatically on each prey when Hunted Prey is created |
| Sword and Pistol (Melee) | `Compendium.pf2e-ranged-combat.effects.Item.uBNgQB5SpFpRzg3w` | until turn end | One-handed melee hit, with the Sword and Pistol feat (`targetId` = target Token UUID, not a weapon id) |
| Sword and Pistol (Ranged) | `Compendium.pf2e-ranged-combat.effects.Item.kJvn2fXHkjUnexyD` | until turn end | One-handed firearm/crossbow hit within reach, with the feat |
| Ranger's Animal Companion (feat) | `Compendium.pf2e-ranged-combat.feats.Item.bmDVg2hU3CSAZGJ8` | - | Link Animal Companion macro |
| Masterful Animal Companion (feat) | `Compendium.pf2e-ranged-combat.feats.Item.tM1C9zcBJChHd0oR` | - | Link Animal Companion when the ranger has Masterful Companion |

Each per-weapon effect stores the weapon in `flags.pf2e-ranged-combat.targetId` and
`flags.pf2e.rulesSelections.weapon`. Most get ` (<weapon name>)` appended to the name; Ammunition Effect and
Loaded Bomb are named differently (see the table). The module strips the effect's `ChoiceSet` rule(s) before
creating it, so no picker appears. Sword and Pistol and Hunted Prey/Prey effects are not per-weapon.

## Macros (compendium "Ranged Combat Macros", pack `pf2e-ranged-combat.macros`)

Every macro is one call into `game.pf2eRangedCombat`. The actor is: the actor of the only open window that has one,
else the single controlled token, else the user's assigned character. A weapon/ammo picker opens when more than one
candidate fits. The assistant cannot run these; ask the GM or player to.

| Macro | Calls | Notes |
|---|---|---|
| Reload | `reload()` | Any non-stowed, non-jammed weapon the module treats as loadable (capacity > 0). Loads selected ammo; on a repeating weapon it cocks (Loaded) or loads a magazine. Triggers Crossbow Ace / Crack Shot |
| Reload Magazine | `reloadMagazine()` | Repeating weapons: swaps in a new magazine (and cocks reload >= 1 weapons) |
| Unload | `unload()` | Returns ammo / magazine to inventory; removes Risky Reload |
| Next Chamber | `nextChamber()` | Capacity weapons: choose the loaded chamber to fire |
| Switch Ammunition | `switchAmmunition()` | Pick the weapon's selected ammo (next reload, or what reload-0 weapons fire) |
| Consolidate Repeating Weapon Ammunition | `consolidateRepeatingWeaponAmmunition()` | Merges the actor's inventory ammo stacks of one kind (partly used magazines) into full stacks plus at most one partial |
| Clear Jam | `clearJam()` | Removes Jammed |
| Hunt Prey | `huntPrey()` | Uses the user's current targets (1, or up to 2/3 with Double Prey/Triple Threat) |
| Link Animal Companion | `linkCompanion()` | Uses the user's single target |
| Load / Unload Alchemical Crossbow | `loadAlchemicalCrossbow()` / `unloadAlchemicalCrossbow()` | Weapon base item `alchemical-crossbow`; lesser elemental bomb (`alchemical-bomb` with an element trait), 3 charges |
| Alchemical Shot | `alchemicalShot()` | Needs the Alchemical Shot feat; uses a bomb on an equipped firearm/crossbow |
| NPC Weapon Configuration | `npcWeaponConfiguration()` | Dialog; NPCs only |
| Fully Reload | `fullyReload()` | **Broken in 8.0.9**: function does not exist |
| Reload NPCs | `reloadNPCs()` | **Broken in 8.0.9**: function does not exist |

Character-sheet Strike buttons (characters only, added by wrapping `prepareStrike`): Reload, Reload Magazine,
Next Chamber, Unload, Clear Jam (when jammed), and for thrown weapons Draw 1H/2H, Pick Up 1H/2H, Remove (empty
held stack). NPC sheets get no buttons; use the macros.

## Attack-roll checks (roll cancelled with a warning when any fails)

Run in `game.pf2e.Check.roll` for `attack-roll` contexts with a weapon or NPC `melee` item. Checks 1-5 run only
when the weapon expends ammunition; check 6 runs for any thrown ranged attack:

1. Weapon has a Jammed effect.
2. Repeating weapon: no magazine loaded; magazine empty; not enough uses for `expend`; reload >= 1 and no Loaded effect.
3. Capacity weapon: nothing loaded; no chamber selected (no Chamber Loaded effect).
4. Other weapons with capacity > 0: no loaded round with enough uses (a picker may open if several are loaded).
5. Reload-0 weapons that use ammo: no ammo selected or not enough.
6. Thrown weapons (`thrown` trait, thrown-weapon system on for that actor, linked to a physical weapon): no
   equipped stack in the group, or the equipped stacks all have quantity 0. (The returning-rune exemption applies
   only after the roll: such weapons are not moved to a dropped stack.)

After a successful roll (unless the roll option `skip-post-processing` is set): ammo is consumed, Loaded /
Chamber Loaded removed as appropriate, the thrown weapon moves to a "dropped" stack, feat effects update, and a
chat line is posted per `postAmmunitionToChat` (simple lines also need `postActionToChat` above 0).

## Engine selection details

- `character`: sub-item engine when pf2e version > 7.7. Loaded rounds = weapon `system.subitems`
  with quantity > 0, sorted by `sort`. Selected ammo: reload-0 non-repeating weapons use `system.selectedAmmoId`;
  others use `flags.pf2e-ranged-combat.ammunitionId`. The module disables pf2e's own ammo consumption on Strikes
  and does it itself.
- `npc` with actor flag `enableAdvancedAmmunitionSystem` true: Advanced engine (state in effect flags, see SKILL.md).
- Any other `npc`: Simple engine. Weapons are the NPC's `melee` items, linked to an inventory weapon by
  `flags.pf2e-ranged-combat.weaponId` or pf2e's `flags.pf2e.linkedWeapon`. Ammo: flag `ammunitionId`, else the
  first compatible ammo. If none and `requireAmmunitionNPC` is false, a fake round is used (nothing is consumed or posted). Repeating weapons are
  always treated as loaded. Single-shot/capacity weapons count as loaded only with a Loaded effect when
  `preventFireNotLoadedNPC` is true.

## Hunt Prey rules written by the module

When Hunt Prey runs, the module overwrites `system.rules` on the actor's items that match these compendium
sources with its own rule sets: Hunt Prey action (`Compendium.pf2e.actionspf2e.Item.JYi4MnsdFu618hPm`),
Masterful Hunter, Outwit, Precision, Flurry and the Masterful Hunter variants (pf2e `classfeatures`). The Hunt Prey
rules add a toggle roll option `hunted-prey`, +2 Seek/Track, and `ignore-range-penalty:2`. Precision tracks the
attack number with a `precision` roll-option selection that advances on each damage roll against the prey in an
active encounter and resets to `first-attack` at start of turn and at encounter end. NPCs: a `first-attack`
RollOption on a Hunt Prey/Precision action is toggled the same way. Shared-prey Hunter's Edge
effects from pf2e `feat-effects` are rewritten at creation to include the module rules and TokenMarks.

Double Prey allows 2 targets, Triple Threat 3; Shared Prey adds a link to the matching Hunter's Edge effect in chat.
