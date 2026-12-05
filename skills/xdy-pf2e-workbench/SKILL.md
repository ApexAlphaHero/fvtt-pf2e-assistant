---
name: xdy-pf2e-workbench
description: PF2e Workbench (xdy-pf2e-workbench) is a grab-bag Foundry VTT module for pf2e. It covers NPC token name mystification, NPC item mystification, attack and targeting reminders, the Hero Point handler and variant hero point rules, auto damage rolls, dying, wounded, stunned and frightened automation, private spellcasting, Learn a Spell, the NPC scaler, Basic Action Macros (BAM) and canvas pointer. Use when a GM mentions Workbench or xdy, mystify or demystify, hero point timer, Keeley's rule, autoroll damage, auto dying, Minimum Frightened, NPC scaler, BAM, or its settings or flags.
---

# PF2e Workbench (xdy-pf2e-workbench) v7.7.5 on Foundry v14 / pf2e

Module id, setting namespace and flag namespace: `xdy-pf2e-workbench`. Every setting, with its
key, scope, default, choices and English hint, is listed in [settings.md](settings.md).
Macro API global: `game.PF2eWorkbench`. The module does **not** set `game.modules.get(id).api`.

Workbench is a set of independent features. Almost every feature is off by default and is
switched on by a world or client setting. Most automation runs in a player's or GM's browser
when chat messages, turns or HP changes happen. It does not run on the server.

## What it does in play (by settings section)

- **NPC Mystification**: renames an NPC token from its traits, e.g. "Large Undead Skeleton"
  plus an optional prefix, postfix or number. This happens when the GM drags the NPC onto
  the scene while holding the modifier key (`npcMystifierModifierKey`, default CONTROL;
  `ALWAYS` mystifies every drop, `DISABLED` none). The GM can also use the Token HUD toggle
  (icon from `npcMystifierIcon`, default eye-slash) or the keybind "npcMystifierMystifyKey"
  (default Shift+M) on the selected tokens; both need `npcMystifier` on. The mystifier
  always skips the party actor, the party's character members (not minions or eidolons)
  and the actor types listed in `npcMystifierExcludeActorTypes`. The drop and the HUD also
  skip player-owned tokens; the keybind does not. To demystify, the module restores the
  prototype token name, or the stored original name if
  `npcMystifierDemystifyToOriginalTokenName` is on.
- **Item Mystification**: when an NPC token is created (`onScene`) or an NPC drops to 0 HP
  (`onZeroHp`), the module marks the NPC's magical and alchemical physical items as
  unidentified, using per-rarity level thresholds. These automatic triggers only run if the
  pf2e system setting "NPCs are lootable" is on.
- **Reminders**:
  - `reminderCannotAttack` warns about, or cancels, attacks by an unconscious, dead or 0 HP
    token.
  - `reminderTargeting` warns about, or blocks, attack rolls made with no target.
  - `actionsReminderAllow` posts the number of actions in chat each turn (Quickened,
    Slowed, Stunned).
  - `reminderBreathWeapon` adds a "Used ..." effect that lasts 1d4 or 1d6 rounds after a
    recharge ability is posted.
  - The Hero Point handler is a GM dialog plus a timer. It resets or adds hero points for
    the party and gives 1 hero point to a random or chosen character.
- **QoL**:
  - The NPC scaler is an Actors-directory context menu entry, "Scale to Level". It creates
    scaled copies of the NPC.
  - Private spellcasting: Ctrl+click Cast sends a whisper, with an optional public "a
    spell was cast" card.
  - Learn a Spell: a prompt appears when a character adds a spell, with a check, a cost and
    debt items.
  - Rarity colours on sheets, license tags, and spell-to-chat as a link.
- **World Automation**:
  - Move a combatant who drops to 0 HP to just before the current combatant.
  - Choose who may autoroll damage (`autoRollDamageAllow`).
  - Apply persistent damage and healing.
  - Dying, wounded and unconscious automation, with nonlethal handling.
  - Characters drop held items when they become unconscious and sheathe weapons when the
    encounter ends.
- **Client Automation** (each user, only if the GM allows it):
  - Autoroll damage for strikes, spell attacks and save spells.
  - Dying recovery roll results.
  - Reduce Frightened at the end of each turn.
  - Select the current combatant at turn start, and clear or restore targets.
- **House Rules**:
  - `heroPointRules`: Keeley's rule (+10 if the reroll d20 is 10 or less), use the
    higher roll, or Heroic Rerolls (a d20 below 10 becomes 10).
  - Ancestry Paragon and Dual Class campaign feat sections.
  - Housepatcher (JSON that permanently patches system compendiums; see below).
  - Destroy the scroll when learning a spell from it.
- **Canvas Features**: a canvas pointer icon (key X) with optional ping, token animation
  speed, and a custom pause image and text.
- **Compendiums**:
  - "PF2e Workbench Items" (`xdy-pf2e-workbench.xdy-pf2e-workbench-items`): aura effects
    (Courageous and Rallying Anthem, Dirge of Doom, Bane, ...), Effect: Minimum
    Frightened, Effect: Dirge Of Doom, Effect: Change Focus Point Maximum, and undead
    adjustments.
  - Macro packs: BAM, Refocus, NPC Scaler, Build Npc Spellbook Journal, plus Symon's
    macros and the customizable macros.

## Data model (flags)

All flags are under `flags.xdy-pf2e-workbench`.

| Document | Key | Type | Written by | Meaning |
|---|---|---|---|---|
| Token | `originalTokenName` | string | mystifier, first time it mystifies a token | Token name before mystification. Used on demystify only if `npcMystifierDemystifyToOriginalTokenName` is true. |
| Actor (derived) | `condition.frightened.min` | number | Rule element on "Effect: Minimum Frightened" (badge value) and "Effect: Dirge Of Doom" (1) | Automatic Frightened reduction (`decreaseFrightenedConditionEachTurn`) won't go below this. |
| Actor | `stunReduction` | `{combat: id, round: n, reducedBy: n}` | `autoReduceStunned` at turn start | Record of the last automatic Stunned reduction. |
| Actor | `dyingLastApplied` | number (ms epoch) | dying automation | Debounce stamp. Don't edit. |
| Actor | `learnSpellFailures` | `{ "<ident>": {level, timestamp} }` (timestamp = world time in seconds) | Learn a Spell | Failed learn attempts. `<ident>` is `sourceId:<uuid>` or `slug:<slug>`, with `.` replaced by `!`. A failure blocks a retry until the character levels up (Magical Shorthand allows a retry after a week). |
| Actor (party) | `partymembersThatHaveGottenHeropoints` | string, comma-separated actor ids | Hero Point handler (`randomPartymemberThatHasNotReceivedAHeropoint`) | Who already got the random hero point in this cycle. |
| User | `heroPointHandler.startTime` / `.remainingMinutes` / `.timeout` | number | Hero Point handler timer | Timer state on the GM's User. You cannot edit it, because update-document refuses User documents. |
| User | `rememberedTargets` | `{ combatantId: tokenId[] }` | `rememberAndReaddCombatantTargets` | Saved targets for each combatant. Also on User, so you cannot edit it. |
| ChatMessage | `noAutoDamageRoll` | boolean | other modules or macros | If true, Workbench does not autoroll damage for that message. |

Hero points themselves are pf2e data: `system.resources.heroPoints.value` (with `.max`) on
character actors.

A token counts as mystified when its name does **not** contain the actor's prototype token
name. That is the same test the module uses.

## Settings that matter

Never assume values. Read them first:
`get-settings {"module":"xdy-pf2e-workbench"}`.

- Submenu settings show `shownInMenu: false`. In the UI they are under Configure Settings ->
  Module Settings -> PF2e Workbench -> the section buttons (NPC Mystification, Item
  Mystification, Reminders, QoL, World Automation, Client Automation, House Rules, Canvas
  Features).
- Master switches: `npcMystifier`, `npcMystifyAllPhysicalMagicalItems`,
  `reminderCannotAttack`, `reminderTargeting`, `actionsReminderAllow`, `heroPointHandler`,
  `npcScaler`, `castPrivateSpell`, `enableGeneralLearnSpell`, `autoRollDamageAllow`,
  `autoGainDyingAtZeroHP`, `heroPointRules`, `canvasPointer`, `tokenAnimation`.
- Gate plus client opt-in:
  - `autoRollDamageAllow` (world: `none`/`all`/`gm`/`players`) only sets who may use the
    client settings `autoRollDamageForStrike`, `autoRollDamageForSpellAttack` and
    `autoRollDamageForSpellWhenNotAnAttack`. Each user must turn on their own client
    setting.
  - `handleDyingRecoveryRollAllow` and `handleDyingRecoveryRoll` work the same way.
- Sub-options only work if their parent is on. For example, the `nonLethalIsNotLethal` and
  `autoGainDyingAtZeroHPIfCriticallyHitOneMore` group needs `autoGainDyingAtZeroHP` to be
  set to something other than `no`. The `castPrivateSpell*` options need `castPrivateSpell`.
  When a parent is turned off in the module's own form, the form resets its children to
  false. set-setting does not do that.

## Inspect

- `list-modules {"activeOnly":true}`: confirm that `xdy-pf2e-workbench` 7.7.5 is active.
  Also check for PF2e Toolbelt (`pf2e-toolbelt`), which the save-spell integration uses,
  and for `multilevel-tokens`, which clashes with `tokenAnimation`.
- `get-settings {"module":"xdy-pf2e-workbench"}`: shows which features are on.
- Mystification:
  - `list-placeables {"type":"tokens","flag":"xdy-pf2e-workbench"}` lists the tokens that
    were mystified at least once (demystifying does not remove the flag).
  - `get-document-raw {"uuid":"Scene.<id>.Token.<id>","path":"flags.xdy-pf2e-workbench"}`
    gives `originalTokenName`.
  - To decide whether a token is mystified now, compare the token `name` with the
    actor's prototype token name: `get-document-raw {"uuid":"Actor.<id>","path":"prototypeToken.name"}`.
- Minimum Frightened: `get-actor {"actor":"<name>","includeItems":true}` and look for
  "Effect: Minimum Frightened" or "Effect: Dirge Of Doom" and its badge. The flag is
  derived data, so it does not appear in get-document-raw unless someone stored it on the
  actor source.
- Learn a Spell lockouts:
  `get-document-raw {"uuid":"Actor.<id>","path":"flags.xdy-pf2e-workbench.learnSpellFailures"}`.
- Random hero point rotation: find the party actor with `find-actors {"type":"party"}`,
  then `get-document-raw {"uuid":"Actor.<partyId>","path":"flags.xdy-pf2e-workbench"}`.
- Hero points: `get-actor {"actor":"<pc>"}` (resources), or get-document-raw with path
  `system.resources.heroPoints`.

## Change

Every write tool asks the GM for approval. Always give a concrete reason.

- **Turn a feature on or off**: `set-setting {"module":"xdy-pf2e-workbench","key":"reminderTargeting","value":"reminder","reason":"Warn when attacking without a target"}`.
  Use the exact choice strings from [settings.md](settings.md). Item thresholds are
  strings, e.g. `"value":"2"`. Most automation settings have `requiresReload`, so tell the
  GM to reload (F5). Players must reload too.
- **Hero points**:
  `update-document {"uuid":"Actor.<pcId>","changes":{"system.resources.heroPoints.value":2},"reason":"Award hero point"}`.
  Clamp to `system.resources.heroPoints.max`, usually 3. Do this once for each PC. This is
  the same update that the module's `addHeroPoints` and `resetHeroPoints` make.
- **Minimum Frightened** (the preferred way, because it is visible on the sheet):
  `add-from-compendium {"actor":"<name>","uuids":["Compendium.xdy-pf2e-workbench.xdy-pf2e-workbench-items.Item.Er8NTtocbKcUpBAa"],"reason":"Frightened can't drop below 1"}`.
  Then set the badge:
  `update-document {"uuid":"Actor.<id>.Item.<effectId>","changes":{"system.badge.value":2},"reason":"Minimum frightened 2"}`.
  Dirge of Doom effect: `...Item.Z2RXTsLcFQEU5Qaj` (it also grants Frightened). Focus cap
  effect: `...Item.PBIkiYXCb5bPL3L4` (the badge sets the focus point maximum).
- **Mystify or demystify a token without the module**: set the name directly with
  `update-document {"uuid":"Scene.<s>.Token.<t>","changes":{"name":"Medium Undead"},"reason":"Mystify"}`.
  Before the first mystify, store the original name:
  `"flags.xdy-pf2e-workbench.originalTokenName":"<current name>"`. To get a name built from
  the module's trait rules, use the command `mystify-token` below.
- **Clear a Learn a Spell lockout**:
  `update-document {"uuid":"Actor.<id>","changes":{"flags.xdy-pf2e-workbench.learnSpellFailures.-=sourceId:Compendium!pf2e!spells-srd!Item!<id>":null},"reason":"GM allows retry"}`.
  Delete the whole map with `"flags.xdy-pf2e-workbench.-=learnSpellFailures":null`.
- **Reset the random hero point rotation**:
  `update-document {"uuid":"Actor.<partyId>","changes":{"flags.xdy-pf2e-workbench.-=partymembersThatHaveGottenHeropoints":null},"reason":"New cycle"}`.
- **`noAutoDamageRoll`**: don't set it. It only matters to other modules or macros that create
  chat messages; mention it when explaining why a damage roll was not autorolled.

## Only the module's UI can do these

- The Hero Point handler dialog and its timer (keybind "heroPointHandler", no default).
  The timer lives on the GM's User flags and in a browser `setTimeout`.
- Mystify from the Token HUD or the keybind. "Add user targets" (keybind, GM, no default).
  "Move before current combatant" (keybind on the selected token, no default). The tool
  equivalent is `update-document {"uuid":"Combat.<c>.Combatant.<id>","changes":{"initiative":<n>},"reason":"..."}`
  with `<n>` just above the current combatant's initiative (the module uses current + 2, or
  the midpoint to the next higher initiative). Canvas pointer (key X). The NPC roller
  button in the Journal directory (`npcRoller`).
- Basic Action Macros (Follow the Expert is one of its buttons), Refocus, NPC Scaler and
  Build Npc Spellbook Journal open dialogs or act on the GM's *selected* token. You can't
  run them. Point the GM at the macro in the compendium "PF2e Workbench Macros
  (xdy-pf2e-workbench-macros)". The NPC scaler is also the Actors directory context menu
  entry "Scale to Level" (needs `npcScaler`). Hypercognition has no packaged macro; it is
  only reachable from a GM-written macro, so don't offer it.
- Private spellcasting, Learn a Spell prompts, autoroll damage, and dying and frightened
  automation all react to clicks and events in a user's browser. You can't trigger them.
- Housepatcher (`housepatcher` setting): a JSON array of `unlock`/`update`/`delete`/`lock`
  actions on pf2e compendiums. It runs on every load and **permanently** edits the system
  packs; to undo it, the pf2e system has to be reinstalled. The upstream doc calls it
  unsupported. Don't write it unless the GM explicitly insists and has a backup.

## Module commands

If `list-module-commands {"module":"xdy-pf2e-workbench"}` lists them, use:

- `mystify-token {token, mystify}` [approval]: runs the module's own mystify (`true`) or
  demystify (`false`) on a token UUID in the active scene. The GM must be viewing that
  scene. The name follows the mystifier's naming settings, but the module's API ignores the
  `npcMystifier` switch and the modifier key. Party members and excluded actor types are
  silently skipped (the result then shows `changed: false`). Demystifying can also rename
  other mystified tokens of the same actor on that scene
  (`npcMystifierDemystifyAllTokensBasedOnTheSameActor`). If a prefix, postfix or word-prefix
  setting names a roll table (world table by exact name, else the module's internal tables;
  the default postfix is "Workbench Adjectives"), mystifying draws from it.
- `scale-npc {actor, level}` [approval]: NPC scaler for a world NPC actor UUID. It creates a
  scaled **copy** with the same name in an Actor folder "Level N" (inside a folder named
  "cr-scaler" if one exists), or updates an existing world actor with the same name in any
  folder named "Level N". The original actor is unchanged. Allowed levels are -1 to 24. To
  scale to a range, call it once per level.
- `mystify-npc-items {actor}` [approval]: marks the NPC's (or NPC token's) qualifying
  magical and alchemical items as unidentified, using the `mystifyThreshold*` settings
  (the `Pl` set if `npcMystifyAllPhysicalMagicalItemsOfThisLevelOrGreaterUsingPartyLevel`
  is on, else `Abs`). It does nothing while the thresholds in use are `"999"`, which is the
  default.

If a command is missing, fall back to the generic tools above, or tell the GM which UI to
use.

## Pitfalls

- After changing a setting that has `requiresReload`, the hooks may not update until every
  client reloads. The GM's change does broadcast an `updateHooks` socket to players, but
  reload anyway.
- Client-scope settings, such as autoroll damage, dying recovery, frightened reduction,
  collapse and expand options, BAM view and ping volume, belong to each user's browser.
  set-setting only changes the browser the assistant is connected through. Players must
  set their own.
- get-settings may show `"[redacted]"` for harmless keys, e.g. `tokenAnimationSpeed` or
  `npcMystifierDemystifyAllTokensBasedOnTheSameActor`. Ask the GM for the value. Don't
  overwrite it blindly.
- `reminderCannotAttack` may read back as `false` or `"false"`. Both mean off.
- The mystifier works on the **active** scene (`game.scenes.current`) and updates through
  the **viewed** canvas scene. If the GM is viewing a different scene, the module's
  mystify fails or does nothing.
- The automatic item mystification (`onScene`, `onZeroHp`) requires the pf2e setting "NPCs
  are lootable" (`pf2e.automation.lootableNPCs`). If it's off, nothing happens
  automatically. The `mystify-npc-items` command does not need it.
- Ancestry Paragon and Dual Class need the pf2e "Campaign Feats" setting. Any change to
  `legacyVariantRuleAncestryParagon` / `legacyVariantRuleDualClass` removes the module's
  section (`xdy_ancestryparagon` / `xdy_dualclass`) from `pf2e.campaignFeatSections`; on the
  next load the module adds it back if the setting is on. So reload after turning one on. It
  does not move feats.
- Overlap: PF2e Toolbelt, PF2e HUD, PF2e Dailies and pf2e Utility Buttons do some of the
  same things. Upstream advises disabling the Workbench version when both do the same job.
  The module is known to clash with PF2e Sheet Skill Actions and PF2e Toolbox.
- Rule-element flags (Minimum Frightened) exist only on the prepared actor. To change
  them, edit the effect item's badge, not the actor flags.
- Do not change `workbenchVersion`. The module uses it for its own bookkeeping.

Source: https://github.com/xdy/xdy-pf2e-workbench at tag v7.7.5 (commit e38d2ad09e1d0d01a8ffa7a4f82c89a69ae4d3b3). The setting keys were checked against a live world.
