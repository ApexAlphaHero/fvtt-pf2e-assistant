---
name: pf2e-avoid-notice
description: PF2e Avoid Notice (pf2e-avoid-notice) compares stealth-initiative rolls against each opposing combatant's Perception DC when the GM clicks Begin Encounter, writes a GM-only Unnoticed/Undetected/Hidden/Observed breakdown onto the initiative card, and can apply hidden/undetected conditions or PF2e Visioner states. It also has "misfit" extras like Raise a Shield on Defend, auto-Rage and spell-damage autoroll. Use when a GM mentions Avoid Notice, stealth for initiative, sneaking at combat start, visibility handler, Unnoticed, or why a token was or was not hidden.
---

# PF2e Avoid Notice (pf2e-avoid-notice) v14.0.2

The module has **no public API, no document flags of its own, no macros and no
compendium**. It does all its work in a `combatStart` hook on the client of the user who
clicks *Begin Encounter*, plus four keybindings, and its settings control it. You
cannot start that hook yourself. Your job is to explain results, check that combatants
are set up so the hook picks them up, change settings, and clean up afterwards.

It requires `socketlib`. It is built for pf2e (and sf2e).

## What it does in play

When combat starts (GM clicks *Begin Encounter*):

1. **Picks the avoiders** (`esmodules/combat.js`):
   - A "PC" here is a combatant whose actor is in a party (`actor.parties.size > 0`) and
     has `system.exploration` (character actors).
   - Non-PC combatants (NPCs, PCs outside any party) are avoiders when the combatant's
     `flags.pf2e.initiativeStatistic === "stealth"`.
   - PCs, when the setting `requireActivity` is true (the default), are avoiders when
     the **Avoid Notice exploration activity** is active. That means
     `actor.system.exploration` holds the id of an owned item with slug `avoid-notice`.
     The skill they rolled for initiative does not matter. A PC who rolled Stealth for
     initiative **without** that activity is not an avoider. Their initiative card is
     replaced with "{actor} needs to use Avoid Notice if wanting to hide at combat start."
   - When `requireActivity` is false, PCs are avoiders when their initiative statistic is
     `stealth`, the same rule as for NPCs.
2. **Picks the observers for each avoider**: every combatant whose token disposition
   differs from the avoider's. If `hideFromAllies` is on, every other combatant counts.
   Party-alliance minion tokens and eidolon tokens on the scene are added, even when they
   are not combatants. **Hazards are never observers.**
3. **Compares the rolls** (`esmodules/observation-logic.js`). For each pair:
   `delta = avoider.initiative + coverBonus − observer Perception DC`.
   - Degree of success: delta ≤ −10 crit fail, −9..−1 fail, 0..9 success, ≥10 crit
     success. A natural 20 on the initiative die raises the degree by one step and a
     natural 1 lowers it by one.
   - crit fail → `observed`, fail → `hidden`, success or crit success → `undetected`.
     It becomes `unnoticed` instead if `useUnnoticed` is on **and** the avoider's
     initiative is higher than the observer's initiative.
   - Cover bonus: only when the resolved handler is `visioner` or `perception` is that
     module asked for cover from each observer (standard = +2, greater = +4, anything
     else = +0; with `perception` and `computeCover` off the module reads an unset field,
     so cover is always +0). With any other handler (`auto` with neither installed,
     `disabled`, `best`, `worst`) it uses the bonus from an `effect-cover` item on the
     avoider (Effect: Cover, its `rulesSelections.cover.bonus` of 2 or 4).
   - With `strict` on, an observer only counts if the avoider has standard or greater
     cover from it, or Visioner says the avoider is `concealed` from it. Otherwise the
     result is forced to `observed` and the delta shows a trailing `!`.
   - With `useUnnoticed` on, a trailing `?` on an `undetected` delta means the observer is a minion or eidolon
     with no initiative, so the result may really be "unnoticed".
4. **Writes the chat summary** (unless `noSummary`). It finds the avoider's initiative
   message: the newest message from that token with `flags.core.initiativeRoll`, or
   failing that the newest check message whose `flags.pf2e.modifierName` matches the
   initiative statistic and whose total equals the combatant's initiative. It
   **overwrites that message's content** with the dice plus GM-only
   (`data-visibility="gm"`) tables grouped Unnoticed / Undetected / Hidden / Observed.
   Each row is the observer name and the delta. A struck-out delta means the old value
   before cover. If no message is found, it creates a new chat message for the avoider.
5. **Misfit extras**: `raiseShields` makes PCs with the *Defend* exploration activity and a
   held shield Raise a Shield (via `game.pf2e.actions.raiseAShield`). A PC with no held
   shield gets a "must have a shield equipped" line on the card. `rage` makes PCs with
   the `quick-tempered` feat use their `rage` action, if it has a self-applied effect.
   Then PCs who rolled Stealth without Avoid Notice get their warning line (step 1).
6. **Applies visibility** with the visibility handler (see settings).
7. **Reveals GM-hidden combatant tokens** if `removeGmHidden` is on. Hazards are skipped.
   With `useUnnoticed` on, a hidden token stays hidden when it is `unnoticed` by every
   party PC in the combat; and if no party PC is a combatant, no hidden token is
   revealed at all.
8. **Pans and zooms** each non-GM player's canvas to the combatants (client setting
   `panZoomToCombat`, sent via socketlib).

When combat is deleted, if `clearPartyStealthAfterCombat` is on, the active GM clears
hidden, undetected and unnoticed conditions (and Visioner/Perception data) from the
party tokens on the current scene.

With `autorollSpellDamage` (a client setting, off by default) on, a non-attack spell's
damage is rolled at once when its cast card has a Roll Damage button. This happens for
the user who cast it.

## Data model

- **No `flags.pf2e-avoid-notice` anywhere.** Do not look for or write them.
- What it **reads**:
  - Combatant `flags.pf2e.initiativeStatistic` (`"stealth"`, `"perception"`, a skill slug).
    The pf2e system sets this from the actor's initiative choice when the combatant
    rolls.
  - Character `system.exploration`: an array of **item ids** of the actor's
    exploration-activity action items. The slugs it checks are `avoid-notice` and
    `defend`.
  - Actor `system.perception.dc`, combatant `initiative`.
  - Item slugs `effect-cover`, `quick-tempered`, `rage`, `effect-raise-a-shield`.
  - Token `disposition`, `hidden`.
- What it **writes**:
  - ChatMessage `content` of the initiative/check card.
  - pf2e conditions `hidden` / `undetected` / `unnoticed` on avoider actors (worst/best
    handlers, clear-stealth).
  - Visioner visibility through `game.modules.get("pf2e-visioner").api.setVisibility`
    / `bulkSetVisibility`. `unnoticed` is sent as `undetected`. Visioner stores the
    result in **its own** flags on the **observer** token, keyed by the avoider's token
    id (`flags.pf2e-visioner.visibility.<avoiderTokenId>` on the observer token).
  - PF2e Perception token flags `flags.pf2e-perception.data.<observerTokenId>.visibility`.
  - Token `hidden: false` (reveal), token `hidden: true` plus actor
    `system.initiative.statistic: "stealth"` (the hideTokens keybind). The module never
    reads `system.initiative.statistic`; pf2e copies it into the combatant's
    `initiativeStatistic` when initiative is rolled.

## Settings

Always read the current values with `get-settings {"module":"pf2e-avoid-notice"}`.
Never assume them. World scope unless noted.

| key | type / default | effect |
|---|---|---|
| `visibilityHandler` | String, `auto` | How results become conditions. See below. |
| `computeCover` | Bool, false | Have Visioner/Perception compute cover fresh at combat start, instead of reading their stored cover. |
| `requireActivity` | Bool, **true** | PCs need the Avoid Notice exploration activity, not just Stealth initiative. |
| `hideFromAllies` | Bool, false | Allies are observers too. |
| `removeGmHidden` | Bool, false | Unhide GM-hidden combatant tokens at combat start. |
| `clearPartyStealthAfterCombat` | Bool, false | Clear the party's stealth when combat is deleted. |
| `useUnnoticed` | Bool, **true** | Use Unnoticed when the avoider also beat the observer's initiative. |
| `noSummary` | Bool, false | Skip the chat-card breakdown. |
| `strict` | Bool, false | Require cover or concealment per observer (the author advises against it). |
| `raiseShields` | Bool, **true** | Raise a Shield for Defend PCs. |
| `rage` | Bool, false | Auto-Rage Quick-Tempered barbarians. |
| `autorollSpellDamage` | Bool, false, **client** | Autoroll damage on non-attack spells. |
| `panZoomToCombat` | Bool, true, **client** | Pan/zoom players to combat. |
| `logLevel` | String `none`/`debug`/`log`, default `none`, **client** | Console logging. |
| `useBulkApi` | Bool, false | Use Visioner's experimental bulk APIs (`bulkSetVisibility`, `clearAllDataForSelectedTokens`). |
| `schema` | String | Internal version marker. Do not change it. |

`visibilityHandler` values:
- `auto`: becomes `visioner` if PF2e Visioner is active, else `perception` if
  pf2e-perception is active. **If neither is active, `auto` applies no conditions at
  all**, just like `disabled`. Only the chat summary appears.
- `disabled`: no conditions are applied.
- `best`: applies one condition to the avoider based on the **least stealthy** result
  across observers. Any `observed` removes all of them, else `hidden`, else
  `undetected`, else `unnoticed`. This **favors the seekers**.
- `worst`: the opposite. It applies the **most stealthy** result (`unnoticed` > `undetected`
  > `hidden` > none). This **favors the sneakers**.
- `visioner` / `perception`: per-observer visibility in that module. These choices only
  exist while the module is active. The value is reset to `auto` at load if the module
  is gone.

The README describes best/worst the other way round. The code above and the in-game
labels ("best" = "favor the seekers") are what actually happens. Quote the in-game
label to the GM.

Changing settings: `set-setting` for world-scope keys, e.g.
`set-setting {"module":"pf2e-avoid-notice","key":"visibilityHandler","value":"worst","reason":"Apply hidden/undetected conditions at combat start (no Visioner installed)"}`.
Client-scope keys (`autorollSpellDamage`, `panZoomToCombat`, `logLevel`) belong to each
browser. Changing them through the tool affects at most the connected GM client, so tell
players to change their own under *Configure Settings → PF2e Avoid Notice*.

## Inspecting with the tools

1. Is it active, and is a visibility module present?
   `list-modules {"activeOnly":true}`: look for `pf2e-avoid-notice`, `socketlib`,
   `pf2e-visioner`, `pf2e-perception`.
2. Settings: `get-settings {"module":"pf2e-avoid-notice"}`.
3. Current combat and combatants: `world-info`. Then read each combatant's initiative
   statistic, e.g.
   `get-document-raw {"uuid":"Combat.<combatId>.Combatant.<combatantId>","path":"flags.pf2e"}`
   (should show `initiativeStatistic: "stealth"` for NPC avoiders).
4. Will a PC count as avoiding? `get-document-raw {"uuid":"Actor.<id>","path":"system.exploration"}`
   gives item ids. Check them with
   `get-document {"uuid":"Actor.<id>.Item.<itemId>"}` and look for slug `avoid-notice`.
   Also check whether the actor is in the party (`find-actors {"type":"party"}` then
   `get-document` on the party).
5. NPC default initiative skill: `get-document-raw {"uuid":"Actor.<id>","path":"system.initiative"}`.
6. Perception DCs for explaining a result: `get-actor {"actor":"<name or uuid>"}`.
7. Conditions applied: `get-actor` (conditions list). For Visioner state, read the
   **observer** token: `get-document-raw {"uuid":"Scene.<sceneId>.Token.<observerTokenId>","path":"flags.pf2e-visioner.visibility"}`
   and look up the avoider's token id. For PF2e Perception, read the **avoider** token:
   `get-document-raw {"uuid":"Scene.<sceneId>.Token.<avoiderTokenId>","path":"flags.pf2e-perception.data"}`
   (keyed by observer token id).
8. Tokens on the scene and who is GM-hidden: `list-placeables {"type":"tokens"}`.

When explaining a breakdown, recompute it as described above (initiative + cover −
Perception DC, nat 20/1 shift, initiative tie-break for Unnoticed) and name the setting
that caused the result.

## Changing things with the tools

Get combatants ready **before** the GM clicks Begin Encounter:

- Make an NPC sneak: set its sheet initiative skill
  `update-document {"uuid":"Actor.<id>","changes":{"system.initiative.statistic":"stealth"},"reason":"Use Stealth for initiative so Avoid Notice treats it as hiding"}`.
  For an unlinked token, use the token's actor UUID
  (`Scene.<s>.Token.<t>.Actor.<a>`) so only that token changes. If it is already in the
  combat tracker, set the combatant instead:
  `update-document {"uuid":"Combat.<c>.Combatant.<id>","changes":{"flags.pf2e.initiativeStatistic":"stealth"},"reason":"..."}`.
- Turn on Avoid Notice for a PC: find the actor's `avoid-notice` action item id
  (`get-actor` with `includeItems`). If it is missing, add it from the pf2e actions
  compendium (`search-compendium {"query":"Avoid Notice","documentType":"Item"}`
  then `add-from-compendium`). Then
  `update-document {"uuid":"Actor.<id>","changes":{"system.exploration":[<existing ids>,"<avoidNoticeItemId>"]},"reason":"Activate Avoid Notice exploration activity"}`.
  Keep the ids that are already there. The array replaces the whole list. Players
  normally toggle this on their sheet or in the party sheet's exploration tab.
- Hide an ambushing NPC from players until combat: `update-document` on the token
  `{"hidden":true}`, together with Stealth initiative as above. This is what the
  "Hide selected tokens" keybind does. For hazards the keybind also adds the `hidden`
  condition.
- After combat, clear stealth by hand: `remove-condition` `hidden` / `undetected` /
  `unnoticed` on each party actor. This does **not** reset Visioner state. Tell the GM to
  use the "Clear stealth from the party" keybind or Visioner's own UI for that.
- Fix a wrong condition after the fact: `set-condition` / `remove-condition`.

## Keybindings (module UI only)

These are unbound by default. Assign them under *Configure Controls → PF2e Avoid
Notice*. You cannot press them, so point the GM to them:
- **Clear stealth from selected tokens**: removes hidden/undetected/unnoticed and any
  Visioner/Perception data.
- **Clear stealth from the party** (GM): the same for the party's tokens on the scene.
- **Hide selected tokens** (GM): token hidden + Stealth initiative (+ hidden condition for hazards).
- **Hide all foundry-hidden loot and hazard tokens** (GM, Visioner only): sets them
  `hidden` to every party token in Visioner.

## Pitfalls

- Everything happens in `combatStart`, on the clicking user's client. Re-rolling
  initiative later does nothing. To re-evaluate, end the combat and start a new one.
- `auto` with no Visioner and no pf2e-perception means **no conditions**. Suggest
  `worst`/`best` or installing Visioner if the GM expected conditions. Neither
  pf2e-visioner nor pf2e-perception is a choice unless active (without them the
  handler list is auto/disabled/best/worst; re-check with get-settings).
- Base pf2e conditions are not per-observer. `best`/`worst` put a single condition on
  the avoider.
- The summary overwrites the initiative card's text. Matching a card by check total can
  pick the wrong card if the token rolled the same total again after initiative.
- PCs with Stealth initiative but no Avoid Notice activity get a warning line instead
  of a breakdown while `requireActivity` is true.
- Raise a Shield needs a **held** shield. The README says full automation of it needs
  *PF2e Toolbelt*'s Actionable "Auto Self-Applied" option. Rage needs the Rage action
  to have a self-applied effect.
- The pan/zoom does not really filter out undetected combatants (the code checks a
  field that is never set), so players' views can include them.
- The `clearMovement` setting is never registered on v14 (its version check splits
  `game.version` without a separator), so it will not appear in `get-settings`.
- Settings changes take effect at the next combat start. No reload is needed, except
  that new visibility-handler choices appear only after a reload once a module is
  enabled.

Source: https://github.com/Eligarf/avoid-notice tag v14.0.2 (commit 6c6e486). Setting
keys were checked in a live world.
