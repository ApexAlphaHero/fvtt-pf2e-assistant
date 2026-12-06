---
name: pf2e-leveler
description: PF2e Leveler (module id "pf2e-leveler") adds a Character Creation Wizard, a Level-Up Planner that stores a level 2-20 plan on the character and applies it on level up, plan comment threads, a player review/approval workflow, and GM Content Guidance (suggested/disallowed/exclusive ancestries, classes, skills, languages, sources). Use when the GM mentions Leveler, "Plan Levels", "Create Character", the level planner or wizard, a character's planned feats/boosts/skill increases, applying a plan on level up, review requests, Content Guidance, or player rarity/compendium restrictions.
---

# PF2e Leveler (pf2e-leveler) 3.12.41

The module (Foundry v13-v14, verified on v14) has **no public API**: no `game.modules.get("pf2e-leveler").api`, no global. Everything the planner and the wizard compute (prerequisites, build state, feat metadata, applying a plan) runs inside their windows. You can read and carefully edit the stored data and settings. Picking feats and applying a plan has to happen in the module's own UI.

## What it does in play

- **Character Creation Wizard**: a wand icon in the pf2e character sheet header, titled "Create Character" (no class yet) or "Edit Character Creation". It is not offered once the actor is above level 1 and has both an ancestry and a class; then the planner is used instead. It walks through ancestry, heritage, background, class, subclass and class-specific steps, deity, boosts, skills, feats, languages, spells, equipment and summary, then writes the choices onto the actor. Draft choices are saved on the actor as `flags.pf2e-leveler.creation`.
- **Level-Up Planner**: the "Plan Levels" icon in the sheet header (only for classes the module supports). It plans level 2-20: class, skill, general, ancestry, archetype (Free Archetype), mythic and dual-class feats, ability boosts, skill increases, INT bonus skills and languages, spells, equipment, retraining, reminders, and custom additions. It is saved as `flags.pf2e-leveler.plan`. Plans can be exported and imported as JSON (UI only).
- **Shift+L** (keybinding `openLevelerForCharacter`) opens the planner if the actor's class is supported, otherwise the wizard. It picks the single controlled token's actor, then the user's assigned character, then the only character the user owns (GMs: the only character in the world).
- **Auto-apply on level up**: when `system.details.level.value` of a character goes up, a `plan` flag exists and it has a `levels` entry for any gained level, the client that made the update gets a modal "Apply Level-Up Plan" confirm dialog. The planner creates an entry for every level that grants a choice (normally all of 2-20), so in practice any saved plan triggers it, even with nothing picked. On confirm it adds feats, boosts, skills, languages, spells, equipment and class-feature choices for every planned level in between. It posts a summary card per level whispered to the GMs and the owners, shows that level's reminders, sets the level, and deducts XP if `resetXpOnLevelUp` is on.
- **Spell preparation sheet**: prepared spellcasting entries with a tradition get an "Add Spells" button on each rank header.
- **Plan comments**: GM and owners can leave comment threads on planner sections and wizard steps. They are stored on the actor; posting through the UI also whispers a notice to the other side (GMs or owning players).
- **Review workflow**: players request GM review. With mode `required`, non-GM users cannot use the planner's Apply / Apply Retraining buttons or the wizard's apply until some request for that actor has status `resolved`. The level-up auto-apply dialog is **not** gated by this.
- **Content Guidance**: the GM marks options as allowed, suggested, not recommended, exclusive, free-archetype exclusive or disallowed. Only non-GM users are restricted; GMs always see and can pick everything.
- Variant rules come from the **pf2e system settings** (`freeArchetypeVariant`, `gradualBoostsVariant`, `automaticBonusVariant`, `mythic`) plus this module's `ancestralParagon` and `enableDualClassSupport`.

## Data model

Flag namespace: `pf2e-leveler`. The data model reference is [data-model.md](data-model.md), with the full plan, creation and comment shapes.

On the **character Actor**:
| Path | Type | Meaning |
|---|---|---|
| `flags.pf2e-leveler.plan` | object | Level plan: `{version:1, classSlug, dualClassSlug, levels:{"2":{...},...,"20":{...}}, apparitions?, sequentialMode?}` |
| `flags.pf2e-leveler.creation` | object | Wizard draft (`version:1`, ancestry/heritage/background/class/... selections). It stays after creation. |
| `flags.pf2e-leveler.planComments` | object | `{ "<partId>": {resolved:bool, messages:[...]}}`. partId is `level:<n>:<section>` or `creation:<stepId>` |

On **embedded Items** that the module creates (it uses these flags to find its own items again; do not edit them):
- spellcastingEntry: `classSpellcastingEntry` (class slug), `classRestrictedSpellcastingEntry` (class slug), `archetypeSpellcastingEntry` (class slug), `archetypeFocusEntry` (archetype slug), `customSpellcastingEntry` (key), `curriculumEntry: true` (wizard school curriculum), `magusStudiousEntry: true`
- feat: `flexiblePreparationFeature: true`
- heritage: `mixedAncestryHeritage: true`, `mixedAncestrySelection` (ancestry slug)

On **ChatMessages**: `flags.pf2e-leveler.reviewRequest` holds a review request delivered as a GM whisper when socketlib is missing or no GM is online. The Review Requests menu imports these into the setting when the active GM opens it. `flags.pf2e-leveler.planCommentNotice: true` marks the whispered "new comment" notices.

The module does not flag scenes, tokens, tiles or journals.

## Settings that matter

Always read the current values with `get-settings {"module":"pf2e-leveler"}`. Never assume them. Keys:

| Key | Scope / type | Effect |
|---|---|---|
| `showPlanButton` | world bool, reload | Show the Leveler header buttons on character sheets. `false` hides both Plan Levels and Create Character (Shift+L still works) |
| `hideSheetButtons` | client bool, reload | Hide the Leveler buttons for one user (Shift+L still works) |
| `autoApplyOnLevelUp` | world bool | Show the apply dialog when the level goes up |
| `resetXpOnLevelUp` | world bool | When a plan is applied, subtract `xp.max` (default 1000) per level gained, floored at 0 |
| `allowIncompleteCreation` | world bool | Allow finishing the wizard with steps still incomplete |
| `showPrerequisites` / `enforcePrerequisites` | world bool | Show prerequisite results / block feats whose prerequisites are unmet |
| `reviewWorkflowMode` | world `"disabled"\|"optional"\|"required"` | Review requests; "required" blocks player apply until approved |
| `ignoreFreeArchetypeDedicationLock` | world bool | Allow a new dedication in a Free Archetype slot without the 2 follow-up feats |
| `enforceSubclassDedicationRequirement` | world bool | Level 2 requires the dedication named by the subclass or class archetype |
| `hideUncommonFeats` / `hideRareFeats` | world bool | Initial rarity filter in the feat pickers (filter only, not a restriction) |
| `playerAllowUncommon` / `playerAllowRare` / `playerAllowUnique` | world bool | Rarities non-GM users may see and select |
| `featSortMethod` | client `LEVEL_DESC\|LEVEL_ASC\|ALPHA_ASC\|ALPHA_DESC` | Default sort in the feat picker |
| `defaultEligibleOnly` | client bool | Feat picker opens with "Eligible Only" turned on |
| `publicationFilterVisibility` | world `show\|hide\|hide-non-gm` | Whether disallowed sources appear in the publication filters |
| `startingWealthMode` | world `DISABLED\|ITEMS_AND_CURRENCY\|LUMP_SUM\|CUSTOM` | Wizard equipment budget (Table 10-10 or custom) |
| `startingEquipmentGoldLimit` | world number (gp) | Budget when the mode is CUSTOM. If it is > 0 while the mode is DISABLED, the module switches the mode to CUSTOM the next time a GM loads the world |
| `ancestralParagon` | world bool, reload | Extra ancestry feat slots at levels 3, 7, 11, 15, 19; with the normal 5/9/13/17 slots that is one ancestry feat at every odd level |
| `enableDualClassSupport` | world bool, reload | Second class in the wizard and planner, plus dual-class feats at even levels |
| `restrictPlayerCompendiumAccess` | world bool | Enforce per-category compendium allow-lists for players |
| `playerDisallowedContentMode` | world `hidden\|unselectable` | Disallowed options are hidden from players, or shown but disabled |
| `customCompendiums` | world object (hidden) | `{ancestries:[packKey], heritages, backgrounds, classes, feats, classFeatures, spells, equipment, actions, deities}`: extra packs on top of the defaults |
| `playerCompendiumAccess` | world object (hidden) | `{enabled:bool, selections:{<category>:[packKey]}}`. Restrictions apply only if this `enabled` AND `restrictPlayerCompendiumAccess` are both true |
| `gmContentGuidance` | world object (hidden) | Content Guidance marks; see [data-model.md](data-model.md#gmcontentguidance) |
| `reviewRequests` | world array (hidden) | Review requests `{id, ts, status, itemUuid, itemName, actorId, actorName, requesterUserId, requesterName, note}` |
| `additionalFeatCompendiums` | world string (legacy) | Comma-separated feat packs, copied into `customCompendiums.feats` at startup when that list is empty |
| `enableReviewRequests`, `requireReviewApproval`, `reviewWorkflowMigrated` | legacy | Migration only; do not touch |

Settings menus (UI only): "Custom Compendium Categories", "Allowed Player Content Sources", "Player Review Requests", "Content Guidance and Restrictions".

## Inspecting

1. Check that the module is active: `list-modules {"activeOnly":true}` and look for `pf2e-leveler`.
2. Read settings: `get-settings {"module":"pf2e-leveler"}`.
3. Find the character: `find-actors {"query":"Valeros","type":"character"}`. Then `get-actor {"actor":"<uuid>","includeItems":true}` shows the current level, feats and skills.
4. Read the plan:
   - `get-document-raw {"uuid":"Actor.<id>","path":"flags.pf2e-leveler.plan"}`. If it comes back as a size outline, narrow it with `"path":"flags.pf2e-leveler.plan.levels.5"` (one level at a time).
   - The planned feat name is under `levels.<n>.classFeats[0].name` (and `skillFeats`, `generalFeats`, `ancestryFeats`, `archetypeFeats`, `mythicFeats`, `dualClassFeats`, `customFeats`). Boosts are under `abilityBoosts`, and skill increases under `skillIncreases[{skill,toRank}]`.
   - No `plan` flag means the planner has never been opened for this character (opening it creates and saves a plan right away).
5. Wizard draft: `get-document-raw {"uuid":"Actor.<id>","path":"flags.pf2e-leveler.creation"}`.
6. Comments: `get-document-raw {"uuid":"Actor.<id>","path":"flags.pf2e-leveler.planComments"}`. A thread is waiting for the GM when it is unresolved and its last message has `isGM:false`.
7. Pending reviews: look at the `reviewRequests` value from `get-settings`, filtered to `status:"pending"`. Requests still sitting in GM whisper chat cards are not in the setting until a GM opens the Player Review Requests menu.
8. Resolve a planned feat to its full text with `get-document {"uuid":"<feat.uuid>"}`.

To explain a plan, summarize it level by level from `levels`. Do not claim the plan is valid or complete; the validator runs only in the planner (sidebar status).

## Changing things

All of these need approval. Read first, then write the whole value back.

**Settings** (`set-setting`):
```json
{"module":"pf2e-leveler","key":"reviewWorkflowMode","value":"required","reason":"Require GM approval before players apply level-ups"}
{"module":"pf2e-leveler","key":"playerAllowRare","value":true,"reason":"Let players pick rare options in Leveler"}
{"module":"pf2e-leveler","key":"startingWealthMode","value":"CUSTOM","reason":"Use a custom starting budget"}
{"module":"pf2e-leveler","key":"startingEquipmentGoldLimit","value":20,"reason":"15+5 gp starting budget"}
```
Settings marked "reload" above take effect only after the clients reload; tell the GM.

**Content Guidance** (`gmContentGuidance`): get the current object, merge in your change, and write back the full object. Example: mark one ancestry suggested, make every unmarked ancestry disallowed for players (an allow-list), discourage Thievery and forbid Draconic:
```json
{"module":"pf2e-leveler","key":"gmContentGuidance","value":{"Compendium.pf2e.ancestries.Item.<id>":"recommended","category-default:ancestries":"disallowed","skill:thievery":"not-recommended","language:draconic":"disallowed"},"reason":"Set Leveler content guidance for the campaign"}
```
Get the UUIDs with `search-compendium {"query":"Gnome","documentType":"Item","pack":"pf2e.ancestries"}`. To clear a mark, remove its key; `"default"` is not stored. Key and value rules are in [data-model.md](data-model.md#gmcontentguidance).

**Approve, dismiss or reopen a review request**: change `status` of the matching `id` in the array to `"resolved"`, `"dismissed"` or `"pending"`, then `set-setting` key `reviewRequests` with the full array. Under `required` mode, any one `resolved` request with that `actorId` unblocks apply for that actor, and it stays unblocked until that request is reopened, dismissed or removed. Prefer `dismissed` over removing an entry: a request that arrived as a GM whisper is re-imported from its ChatMessage when the menu opens, and these tools cannot list chat messages to delete it. To delete one outright, have the GM use the delete button in the Player Review Requests menu.

**Extra compendiums**: `set-setting` `customCompendiums` with the full object, for example `{"feats":["my-module.homebrew-feats"],"spells":[]}`. Use real pack collection keys (`world.x` or `module.pack`). The packs must exist.

**Plan edits** (`update-document` on the Actor). Prefer the planner UI. Only do these when the GM asks. After the first full example, the payloads show only the `changes` object; always pass `uuid`, `changes` and `reason`:
- Delete the whole plan: `{"uuid":"Actor.<id>","changes":{"flags.pf2e-leveler.-=plan":null},"reason":"Reset Leveler plan"}`
- Delete the wizard draft: `{"flags.pf2e-leveler.-=creation":null}`
- Change one skill increase: `{"flags.pf2e-leveler.plan.levels.5.skillIncreases":[{"skill":"athletics","toRank":2}]}`. This replaces the whole array, so keep any other entries (entries with a `source` key come from class features). `toRank` is the skill's rank at that point of the plan + 1, and at most 2 below level 7, 3 at levels 7-14, 4 at 15+.
- Change boosts: `{"flags.pf2e-leveler.plan.levels.5.abilityBoosts":["str","dex","con","wis"]}`. That is 4 at levels 5/10/15/20, or with Gradual Boosts 1 at each of levels 2-5, 7-10, 12-15, 17-20. Use lowercase attribute slugs (`str dex con int wis cha`).
- Clear a feat slot: `{"flags.pf2e-leveler.plan.levels.4.classFeats":[]}`
- Add a reminder: append `{"featSlug":"<slug>","featName":"<name>","message":"<text>"}` to `levels.<n>.reminders` (write the full array). The planner drops a reminder whose `featSlug` matches a feat picked again at that level, so use a slug no planned feat uses.
Do **not** write new feat entries by hand. The planner stores metadata with each feat (system data, skill rules, spellcasting metadata, grant previews) that prerequisites and apply depend on. Ask the GM or player to pick the feat in the planner.

**Reply in a plan comment thread**: read `planComments`, append a message to `messages` of the thread, and write back that one thread. Message shape: `{"id":"<16 random alphanumerics>","authorId":"<GM user id>","authorName":"<GM name>","isGM":true,"text":"...","ts":<epoch ms>,"items":[]}`. Payload: `{"flags.pf2e-leveler.planComments.level:4:classFeat":{"resolved":false,"messages":[...]}}`. To resolve, set `resolved:true`. Only do this when asked; it appears as the GM writing. Unlike the UI, this posts no whisper notice to the owners; use `post-chat` if they should be told.

**Level up and apply**: setting `system.details.level.value` higher with `update-document` triggers the apply dialog **on the client that sent the update**, which is the GM browser running fvtt-pf2e-assistant. It appears only if `autoApplyOnLevelUp` is true and the actor has a `plan` flag with a `levels` entry for a gained level. Tell the GM to confirm it there. Leveling through the sheet or through a player instead makes the dialog show up for that user. You cannot press the dialog's button for them. Retraining ("Apply Downtime Retraining") and applying the current level manually are buttons inside the planner.

## Module commands

None. The module exposes no API. Its apply, validation and planner logic are private ES module functions.

## Pitfalls

- Only the module UI can: pick feats/spells/equipment with prerequisite checks, validate a plan, run the wizard and apply creation, export/import plans, apply retraining, and open the planner on someone's screen.
- `get-actor` shows the actor as it is now, not the plan. The plan is only in the flag.
- If the actor's class changes, the planner discards the stored plan (class slug mismatch) and builds a new one the next time it is opened.
- Leveler reads variant rules from the **pf2e** settings (Free Archetype, Gradual Boosts, ABP, Mythic). After enabling one, existing plans gain the missing slot arrays the next time the planner opens; slots from a disabled variant are not removed from the stored plan.
- `playerCompendiumAccess.enabled` and `restrictPlayerCompendiumAccess` must both be true for compendium restrictions to apply.
- Guidance, rarity and compendium restrictions never apply to GM users. "It works for me" from the GM proves nothing about players.
- `hideUncommonFeats`/`hideRareFeats` only set the picker's starting filter. To restrict players, use `playerAllow*`.
- socketlib is recommended. Without it, or with no GM online, review requests arrive as whispered GM chat cards and show up in the menu the next time a GM opens it.
- The module also supports SF2e and the Anachronism modules; in a pf2e world it uses the PF2e packs (`pf2e.feats-srd`, `pf2e.classes`, and so on), plus the `sf2e-anachronism.*` packs if that module is active, plus `customCompendiums` (custom `sf2e.*` packs are ignored in a pf2e world).
- With player compendium access on, a player sees only the packs listed in `playerCompendiumAccess.selections.<category>`, defaults included: an empty or missing list hides the whole category from players.
- Flags on items the module created (spellcasting entries, curriculum) are how it finds them again. Never rename or delete those flags.

Source: https://github.com/roileaf/pf2e-leveler at tag 3.12.41 (commit e5e06c1ede3a7c04f581d0e540bcb3462df06c09).
