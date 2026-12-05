---
name: pf2-flat-check
description: PF2e Flat Check (module id "pf2-flat-check") automatically rolls a d20 flat check in chat when a pf2e creature strikes, casts a spell or uses an item/action while it is dazzled, blinded, grabbed (manipulate actions), stupefied (spells), or its targets are concealed, hidden, invisible or undetected. Use when the GM asks about "flat check", "Flat Check DC is", why a flat check did or did not roll, concealed/hidden/invisible/undetected targets, dazzled/grabbed/stupefied attackers, True Strike/Sure Strike or See the Unseen, or wants to change the module's settings.
---

# PF2e Flat Check (pf2-flat-check)

## What it does in play

- Hooks `createChatMessage`. Only the **first active GM's client** does the work; if no GM is logged in, no flat checks roll.
- Needs a message with a speaker actor AND an item (strike, spell card, action card, consumable...). Messages without an item never trigger (exception: pf2e's synthetic unarmed strike, which it resolves from the actor's strikes).
- Message filtering (source `scripts/main.js`):
  - Skipped: damage rolls (domains `damage`, `attack-damage`, `damage-received`), persistent-damage and damage-taken rolls.
  - Items of type `ancestry`, `effect`, `feat`, `melee`, `weapon`: only when the message is a roll and not a damage roll (i.e. the attack roll). A plain feat card posted to chat (no roll) never triggers.
  - Items of type `spell`: only the non-roll message (the spell card posted when casting). Spell attack/save roll messages are skipped.
  - Other item types (e.g. `action`, `consumable`): any non-damage message.
  - Messages whose HTML contains the passive or reaction action icon are skipped when `ignorePassiveActions` / `ignoreReactionActions` are on (both default on).
- It checks the **attacker** (message token/actor) and every token **targeted by the user who posted the message**, at message time. Targets the GM sets afterwards do not count.
- It posts a separate chat card: "<Attacker> is <Condition>." / "<Target> is <Condition> to attacker." / "Flat Check DC is N." plus a 1d20 result. Failure = roll < DC. The highest DC among attacker and all targets is used; one roll covers everything.
- If any target is Undetected, the card is whispered to GMs and blind.
- The module does NOT cancel the attack/spell, does not modify the roll, and does not track anything afterwards. The GM adjudicates.
- With Dice So Nice installed it shows the d20.
- Target names are replaced with "Target 1", "Target 2"... when pf2e setting `metagame_tokenSetsNameVisibility` is on and the target token's display name mode is 0/20/40 (none / hovered by owner / owner).

### Condition rules (source `scripts/conditions.js`, `scripts/constants.js`)

Attacker:
| Condition | DC | Notes |
|---|---|---|
| dazzled | 5 | Ignored if attacker has Blind-Fight (slug `blind-fight`). Also makes every target count as concealed. |
| blinded | - | No DC itself; makes every target count as hidden (DC 11). |
| grabbed | 5 | Only when the item has the `manipulate` trait. |
| stupefied N | 5 + N | Only for spells. |

Target:
| Condition | DC | Notes |
|---|---|---|
| concealed | 5 | |
| hidden | 11 | |
| invisible | 11 | Shown as "Invisible", DC as hidden. |
| undetected | 11 | Card whispered/blind to GM. |

Modifiers on the attacker:
- `keen-eyes`, `liminal-fetchling`, or an effect named exactly "Effect: Moth Support Benefit": concealed DC 3, hidden/invisible/undetected DC 9.
- `blind-fight`: target concealed ignored; hidden DC 5; invisible/undetected become hidden DC 5 only if adjacent (<= 5 ft) and attacker level >= target level.

Built-in effect rules (slug on the attacker's items):
- `spell-effect-true-strike`, `spell-effect-sure-strike`: remove target concealed and invisible. (Hidden/undetected still apply, and an attacker's own dazzled still gives its DC 5 check; only the concealed it adds to targets is removed.)
- `spell-effect-see-the-unseen`: target invisible -> concealed, undetected -> concealed.

Conditions are also picked up from the message's context roll options (`flags.pf2e.context.options`): `self:condition:<slug>` and `attacker:condition:<slug>` for the attacker, `target:condition:<slug>` for every target. Only the slugs in the tables above count.

Area effects: if the origin roll options contain `area-effect`, `area-damage` or `aura`, the content has `data-pf2-effect-area`, or the context type is `self-effect`, concealed/dazzled and hidden/invisible/undetected are ignored (grabbed and stupefied still apply).

Optional integrations (only if those modules are active; check with `list-modules`):
- `pf2e-darkness-effects`: target actor flag `flags.pf2e-darkness-effects.darknessLevel` (number) 1 = dim light -> concealed unless the attacker has a sense of type `lowLightVision`; 0 = darkness -> hidden unless the attacker has a sense of type `darkvision`. Senses are read from the attacker's `system.traits.senses`; if that is not an array, the darkness check is skipped entirely. A darkvision-only creature without a `lowLightVision` entry still counts dim-light targets as concealed.
- `pf2e-visioner` (or `pf2evisioner`): Visioner's per-pair visibility (concealed/hidden/undetected) is added to the target, only when setting `usePf2eVisionerAdapter` is on.

## Data model

- The module stores **no** flags on actors, tokens, items or scenes, and has no per-actor configuration. Everything is driven by pf2e conditions/effects on the actors plus world settings.
- Its own chat cards carry `flags["pf2-flat-check"] = true` (a boolean, not an object).
- It reads (never writes) `flags.pf2e.context` / `flags.pf2e.origin` (or `flags.sf2e.*`) on chat messages, and `flags.pf2e-darkness-effects.darknessLevel` on actors.

## Settings (all world scope, all Boolean, no reload needed; read on every message)

| Key | Default | Effect |
|---|---|---|
| `hideRollValue` | false | When true, the card shows "Success"/"Failure" instead of the d20 number. (UI label: "Show 'Success' or 'Failure' Text".) |
| `ignoreConcealed` | false | Ignore attacker dazzled and target concealed. |
| `ignoreGrabbed` | false | Ignore attacker grabbed. |
| `ignoreInvisibility` | false | Ignore hidden, invisible, undetected (and blinded, which becomes hidden). |
| `usePf2eVisionerAdapter` | true | Use PF2e Visioner visibility (no effect if Visioner is not active). |
| `ignorePassiveActions` | true | No flat check for messages showing the passive action icon. |
| `ignoreReactionActions` | true | No flat check for messages showing the reaction action icon. |

Always read current values first; never assume defaults:
```
get-settings {"module": "pf2-flat-check"}
```

## Inspecting

- Is it active and which version: `list-modules {"activeOnly": true}`.
- Is a GM online (required for it to run): `world-info` -> users online.
- Why will/did a flat check roll: 
  1. `get-selection` to get the attacker and the GM's targets (remember: the module uses the targets of the user who rolled).
  2. `get-actor {"actor": "<name or uuid>", "includeItems": true}` for the attacker and each target; look at conditions (dazzled, blinded, grabbed, stupefied, concealed, hidden, invisible, undetected) and items/effects (Blind-Fight, Keen Eyes, True Strike/Sure Strike, See the Unseen).
  3. For a specific slug: `get-document-raw {"uuid": "Actor.<id>.Item.<itemId>", "path": "system.slug"}`.
  4. Apply the tables above; highest DC wins.
- Inspect a flat-check chat card if you have its uuid: `get-document-raw {"uuid": "ChatMessage.<id>", "path": "flags"}` (expect `"pf2-flat-check": true`).
- Darkness integration: `get-document-raw {"uuid": "Actor.<id>", "path": "flags.pf2e-darkness-effects"}`.

## Changing

- Settings (GM approves):
  ```
  set-setting {"module": "pf2-flat-check", "key": "ignoreConcealed", "value": true, "reason": "GM asked to stop auto flat checks for concealment"}
  set-setting {"module": "pf2-flat-check", "key": "hideRollValue", "value": true, "reason": "Show Success/Failure instead of the d20 number"}
  ```
- Make the module roll for a creature: give it the pf2e condition, e.g. `set-condition {"actor": "Goblin Warrior", "condition": "concealed"}`; for the attacker `set-condition {"actor": "Valeros", "condition": "dazzled"}`; stupefied with value: `set-condition {"actor": "Ezren", "condition": "stupefied", "value": 2}`. Remove with `remove-condition`.
- Suppress for one attacker against concealed/invisible: add the True Strike / Sure Strike spell effect from the compendium (`search-compendium {"query": "Effect: Sure Strike", "documentType": "Item"}` then `add-from-compendium {"actor": "<attacker>", "uuids": ["<uuid>"], "reason": "..."}`). Before adding, confirm the effect's slug is exactly `spell-effect-true-strike` / `spell-effect-sure-strike` with `get-document-raw {"uuid": "<uuid>", "path": "system.slug"}`; the module matches only those slugs. Do not hand-craft effects with those slugs unless the GM asks.
- Manual flat check when the module didn't fire (e.g. no GM was online, or a target was set late): `roll-dice {"formula": "1d20", "flavor": "Flat check DC 11 (hidden)"}`; success on >= DC.
- There is nothing to configure per actor or per token; no create/update-document payloads apply to this module.

## Module commands

None proposed. The public API (`game.modules.get("pf2-flat-check").api`) only has `registerIgnoreEffect(slug, conditions, effectTarget)` and `registerReplaceEffect(slug, from, to, effectTarget)`. Rules live in memory on each client, are lost on reload, cannot be listed or removed, and must be registered on the active GM's client (the one that rolls). Persistent custom rules need a world script or another module calling the API in the `pf2-flat-check.registerEffectRules` hook; tell the GM that, do not try to do it.

## Pitfalls

- No active GM = no flat checks. With several GMs, only the first active GM in the user list processes.
- The attacker token is resolved by `message.token` or `canvas.tokens.get(speaker.token)`; adjacency for Blind-Fight uses token positions and the scene grid. If no attacker token is found (e.g. rolled from a sheet with no token on the GM's viewed scene), the attacker's own conditions (dazzled, blinded, grabbed, stupefied) and its Blind-Fight/Keen Eyes/True Strike effects are not seen; only target conditions are checked.
- Spell attack rolls and saves never trigger; the spell card does. Strike attack rolls trigger; strike damage does not.
- Reactions (e.g. Attack of Opportunity cards with the reaction icon) are skipped by default via `ignoreReactionActions`.
- "Invisible" uses DC 11 like hidden; See the Unseen downgrades it to concealed (DC 5).
- True/Sure Strike only removes concealed and invisible, not hidden or undetected.
- `hideRollValue` naming is inverted from what "hide" suggests: true = show text instead of the number.
- Effect matching is by item slug (`i.slug` or `system.slug`); renamed or homebrew effects with other slugs are not recognised. Moth Support is matched by exact name "Effect: Moth Support Benefit".
- The module never blocks the action; if the check fails, tell the GM the action is lost per the rules (strike misses / spell lost per pf2e rules), the module does not enforce it.
- Version 4.0.0 manifest: Foundry 14 only; pf2e >= 8.0.0 (also sf2e).

Source: https://github.com/Latharne/pf2-flat-check at tag V4.0.0 (commit 9696b0fdda6e4773de49cb77e50dc48a2ef82450).
