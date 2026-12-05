# PF2e Leveler data model reference (3.12.41)

Namespace `pf2e-leveler`. The data is read with `get-document-raw` and changed with `update-document` / `set-setting` (approval required).

## Actor flag `plan`

Written by the Level Planner (`actor.setFlag("pf2e-leveler","plan",plan)`). Top level:

| Key | Type | Notes |
|---|---|---|
| `version` | number | `1` |
| `classSlug` | string | Must match the actor's class slug. If it differs, the planner throws the plan away and saves a new one when it opens. |
| `dualClassSlug` | string\|null | Dual-class support only |
| `levels` | object | Keys `"2"`..`"20"`. Only levels that grant a choice exist; with the standard progression that is every level 2-20. |
| `apparitions` | string[] | Animist apparition slugs |
| `sequentialMode` | object? | `{active, targetLevel, currentLevel}` when an existing higher-level actor is being back-filled level by level |
| `importedFromActor` | object? | `{actorLevel, hideHistoricalSkillIncreases}` when the plan was created for an actor already above level 1 |

Per level (`levels.<n>`). Arrays exist only for the choices that level grants, plus the "custom" arrays the planner always adds:

| Key | Shape |
|---|---|
| `classFeats`, `skillFeats`, `generalFeats`, `ancestryFeats`, `archetypeFeats`, `mythicFeats`, `dualClassFeats` | `[featEntry]` (0 or 1 entry each) |
| `customFeats` | `[featEntry]` extra feats beyond the normal slots |
| `abilityBoosts` | `["str","dex","con","int","wis","cha"]` subset. 4 at levels 5/10/15/20; with Gradual Boosts 1 at each of levels 2-5, 7-10, 12-15, 17-20 |
| `intBonusSkills` / `intBonusLanguages` | skill or language slugs gained from an INT increase |
| `skillIncreases` | `[{skill, toRank, source?}]`. `toRank` 1-4 (max 2 below level 7, 3 at 7-14, 4 at 15+); one entry per source, the entry without `source` is the regular increase |
| `customSkillIncreases` | `[{skill, toRank}]` |
| `spells` | `[{uuid, name, img, rank, baseRank, isCantrip, entryType, traits}]`. `entryType` is `"primary"` or a dual or custom entry key |
| `customSpells`, `customSpellEntries` | custom spellcasting entries (`{key,...}`) and their spells (`entryType:"custom:<key>"`) |
| `spellSwaps` | `[{entryType, original{...}, replacement{...}}]` one per entry type |
| `signatureSpells` | `[{uuid, rank, entryType, ...}]` one per entry type and rank |
| `equipment` | slot array of `{uuid, name, img, itemLevel, price, category, quantity, ...}`, `null` = empty slot |
| `customEquipment` | extra items |
| `featGrants` | `[{requirementId, selections:[{uuid,...}], manual?}]` choices granted by planned feats |
| `classFeatureChoices` | `{<featureKey>: {<choiceFlag>: value or {value,...}}}`. When applied, written into the matching class feature's `flags.pf2e.rulesSelections` |
| `retrainedFeats` | `[{fromLevel, category, original, replacement}]` |
| `retrainedSkillIncreases` | skill retrain entries |
| `reminders` | `[{featSlug, featName, message}]` shown after applying that level |

`featEntry`, as the planner writes it: `{uuid, name, slug, img, level, traits[], system{...}, coreMetadataVersion, choices{}, aliases[], aliasesResolved, aliasesVersion, additionalArchetype?, grantedItems?, spellcastingMetadata, spellcastingMetadataVersion, skillRules, skillRulesResolved, skillRulesVersion}`. Do not write one by hand. Clearing a slot (`[]`) is safe.

Apply order for each level (on confirm): boosts → languages → skill increases → feats → feat grants → dual-class features → class-feature choices → spell swaps → spells → equipment → class-specific. Then a chat card, then reminders. At the end the actor's level is set, and XP is reduced if `resetXpOnLevelUp` is on.

## Actor flag `creation`

Written by the Character Creation Wizard. `version:1`. Selections are objects like `{uuid, name, img, slug, traits}` for `ancestry`, `heritage`, `background`, `class`, `subclass`, `deity`, and so on. It also holds `boosts.free[]`, `alternateAncestryBoosts`, `languages[]`, `lores[]`, `skills[]`, `ancestryFeat`, `ancestryParagonFeat`, `classFeat`, `skillFeat`, `dualClassFeat`, `mythicCalling`, `spells{cantrips[],rank1[]}`, `curriculumSpells`, `dualSpells`, `equipment[]`, `classSelections{class{...},dualClass{...}}` (implement, tactics, ikons, innovationItem, innovationModification, kineticGateMode, secondElement, kineticImpulses, subconsciousMind, thesis, apparitions, primaryApparition, sanctification, divineFont, devotionSpell), `featGrants[]` and `grantedFeatChoices{}`. It is only a draft: the actor's real items are what count.

## Actor flag `planComments`

```
{ "<partId>": { "resolved": false, "messages": [
    { "id": "<randomID>", "authorId": "<User id>", "authorName": "...", "isGM": true|false,
      "text": "...", "ts": <epoch ms>, "items": ["<uuid>", ...] } ] } }
```
partId values: `creation:<wizard stepId>` or `level:<n>:<section>`, where section is one of `classFeatures`, `abp`, `spellcasting`, `apparitions`, `retraining`, `grantedChoices`, `boosts`, `intSkills`, `intLanguages`, `classFeat`, `skillFeat`, `generalFeat`, `ancestryFeat`, `skillIncrease`, `archetypeFeat`, `mythicFeat`, `dualClassFeat`, `equipment`, `customPlan`.
The module writes the whole object with `recursive:false`. Writing a single thread through its dot path (`flags.pf2e-leveler.planComments.<partId>`) also works, because partIds contain no dots. A thread with no messages is removed.
Who may resolve a thread: any GM; a player only for a thread they started. A thread waits for the GM when it is unresolved and its last message has `isGM:false`.

## Setting `gmContentGuidance`

A world object. Its keys:

| Key form | Applies to |
|---|---|
| `Compendium.<pack>.Item.<id>` (item UUID) | That ancestry, heritage, background, class or class-archetype feat. Feat, spell and item pickers also honor UUID marks. |
| `skill:<slug>` | A skill (acrobatics ... thievery) |
| `language:<slug>` | A language (pf2e language slug) |
| `source-title:<publication title, trimmed, lowercased, single spaces>` | Every item whose `system.publication.title` matches, unless the item has its own mark |
| `category-default:<category>` | Only the value `"disallowed"` has an effect: unmarked items in that category become disallowed for players. Categories: `ancestries`, `heritages`, `backgrounds`, `classes`, `classArchetypes`, `skills`, `languages`, `sources` |

Value is either a status string, or an object when an exclusivity flag is set:
- status: `"allowed"`, `"recommended"` (shown as "Suggested", star, sorted first), `"not-recommended"`, `"disallowed"`
- object: `{"status":"recommended","exclusive":true}` or `{"freeArchetypeExclusive":true}`. `exclusive` limits player choices in that list to the exclusive items. `freeArchetypeExclusive` limits only Free Archetype picks. Neither flag counts when the status is `disallowed`.
- To reset a mark, delete the key. The module never stores `"default"`.

Precedence: the item's own mark, then its source-title mark, then `category-default:sources` (if the item has a source), then the category default. Restrictions affect non-GM users only. `playerDisallowedContentMode` chooses hidden or shown-but-disabled.

## Setting `reviewRequests`

`[{id, ts, status:"pending"|"resolved"|"dismissed", itemUuid, itemName, actorId, actorName, requesterUserId, requesterName, note}]`. When `reviewWorkflowMode` is `"required"`, a non-GM can use the wizard's apply and the planner's Apply / Apply Retraining buttons for an actor only if some entry with that `actorId` has `status:"resolved"`. The level-up auto-apply dialog does not check this.

## Setting `customCompendiums` / `playerCompendiumAccess`

Categories: `ancestries`, `heritages`, `backgrounds`, `classes`, `feats`, `classFeatures`, `spells`, `equipment`, `actions`, `deities`.
PF2e default packs, always included: `pf2e.ancestries`, `pf2e.heritages` + `pf2e.ancestryfeatures`, `pf2e.backgrounds`, `pf2e.classes`, `pf2e.feats-srd`, `pf2e.classfeatures`, `pf2e.spells-srd`, `pf2e.equipment-srd`, `pf2e.actionspf2e`, `pf2e.deities`.
- `customCompendiums`: `{<category>: [packKey, ...]}` adds packs to the defaults.
- `playerCompendiumAccess`: `{enabled: bool, selections: {<category>: [packKey, ...]}}`. A player sees only the packs listed for that category, default packs included; an empty or missing list leaves the player nothing in that category. This applies only while `enabled` and the `restrictPlayerCompendiumAccess` setting are both true.
- If the `sf2e-anachronism` module is active in a pf2e world, its matching `sf2e-anachronism.*` packs are added to the defaults.
