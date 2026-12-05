---
name: pf2e-actions
description: Work out which Pathfinder 2e actions, reactions, free actions, exploration and downtime activities a pf2e character can actually use, then add them to the sheet from the pf2e Actions compendium. Use when asked to "add actions" to a PC, fill in a character's Actions tab, or audit a pf2e sheet's actions, skills or feats.
---

# pf2e character actions

The pf2e Actions tab lists only `action` items that exist on the actor; basic and
skill actions are not shown automatically. This skill picks the right set for a
character, shows it to the GM, and only then adds it.

## 1. Read the character (do not trust the skills list alone)

1. `find-actors` with `type: "character"` to get the UUID (sheets get renamed: match
   by UUID afterwards).
2. Read the source data with `get-document-raw` on the actor UUID. It is large, so
   start with the outline and narrow: `path: "system"` for skills, details and
   attributes; `path: "items"` for the item outline (index, name, type); then
   `items.<n>` (or `items.<n>.system.rules`) for the class, background, ancestry,
   heritage and any feat whose rules you need. `get-actor` gives the prepared
   numbers (modifiers, proficient skills) when you only need those.
3. Collect:
   - **Level, class, ancestry, heritage, background, deity.**
   - **Trained skills = union of all of these.** `system.skills` holds only the
     player's free picks. Also check:
     - the class item's `trainedSkills.value` (e.g. rogue → stealth);
     - the background's `trainedSkills.value` and `.lore`;
     - every item's `rules`: `ChoiceSet` with a skill `selection` (fighter
       "acrobatics or athletics" lives here), and `ActiveEffectLike` with path
       `system.skills.<skill>.rank` (Thief racket → thievery, Dwarven Lore →
       crafting/religion/dwarf-lore);
     - `lore` items with `proficient.value >= 1`.
   - **Gear:** Healer's Toolkit, Repair Kit, Disguise Kit, Thieves' Toolkit,
     Alchemist's Toolkit, writing materials, a shield, crafting tools.
   - **Spellcasting:** any `spellcastingEntry` item, or a class that casts.
   - **Actions already on the sheet:** `action` items, and feats/class features
     with an `actionType` of action/reaction/free (these show on the tab already).
4. Sanity-check the build and report problems before adding anything: free skill
   picks vs `trainedSkills.additional` + Int modifier (+1 replacement when the
   background duplicates a class skill), feat counts per level (L1: 1 ancestry,
   1 class, 1 background skill feat, plus classes that grant a L1 skill feat), duplicate
   feats or granted items, and skill prerequisites of feats (Hefty Hauler →
   trained Athletics). Feats with `flags.pf2e.grantedBy` are granted, not picked.

## 2. Build the list

Start from the basic set, add skill actions by proficiency, then remove anything
gated by gear, casting, or what is already present.

**Requirement gates (leave out when unmet):**

| Needs | Actions |
|---|---|
| Healer's Toolkit | Administer First Aid, Treat Disease, Treat Poison, Treat Wounds |
| Repair Kit | Repair |
| Disguise Kit | Impersonate |
| Writing materials | Create Forgery |
| Thieves' Toolkit + trained Thievery | Disable a Device, Pick a Lock |
| Alchemist's Toolkit + trained Crafting | Identify Alchemy |
| Shield | Raise a Shield, Defend |
| Can cast spells | Detect Magic (exploration), Learn a Spell, Borrow an Arcane Spell, Repeat a Spell |
| Fly Speed | Maneuver in Flight, Arrest a Fall |

**Trained-only actions** (need trained in the skill): Squeeze (Acrobatics),
Disarm (Athletics), Feint (Deception), Craft (Crafting, plus tools), Decipher
Writing and Identify Magic (Arcana/Nature/Occultism/Religion/Society), Treat
Disease and Treat Poison (Medicine), Create Forgery (Society), Cover Tracks
(Survival), Disable a Device and Pick a Lock (Thievery), Earn Income (any trained
skill or Lore). Everything else in the table below can be attempted untrained.

## 3. Confirm, then add

Show the GM the planned list grouped as Encounter / Reactions / Free / per-skill /
Exploration / Downtime, plus what was left out and why. Wait for a yes, then add
them all with one `add-from-compendium` call (`actor`, `uuids`, `reason`); Foundry
asks the GM to approve the batch. If it is declined, stop and ask what to change.
Verify by reading the actor again (`get-document-raw`, `path: "items"`) and
report the count.

## Compendium UUIDs (`Compendium.pf2e.actionspf2e.Item.<id>`)

**Encounter basics:** Strike `VjxZFuUXrCU94MWR`, Stride `Bcxarzksqt9ezrs6`, Step `UHpkTuCtyaPqiCAB`, Interact `pvQ5rY2zrtPI614F`, Seek `BlAOM2X92SI6HMtJ`, Sense Motive `1xRFPTFtWtGJ9ELw`, Take Cover `ust1jJSCZQUhBZIz`, Ready `dLgAMt3TbkmLkUqE`, Escape `SkZAQRkLLkmBQNB9`, Crawl `Tj055UcNm6UEgtCg`, Drop Prone `HYNhdaPtF1QmQbR3`, Stand `OdIUybJ3ddfL7wzj`, Leap `d5I6018Mci2SWokk`, Point Out `sn2hIy1iIJX9Vpgj`, Avert Gaze `UWdRX1VelipCzrCg`, Raise a Shield `xjGwis0uaC2305pm`

**Reactions:** Aid `HCl3pzVefiv9ZKQW`, Grab an Edge `3yoajuKjwHZ9ApUY`
**Free:** Delay `A72nHGUtNXgY5Ey9`, Release `wQYmDStjdjn0I26t`

**By skill**
- Acrobatics: Balance `M76ycLAqHoAgbcej`, Tumble Through `21WIfSu7Xd7uKqV8`, Squeeze `kMcV8e5EZUxa6evt`
- Athletics: Climb `pprgrYQ1QnIDGZiy`, Swim `c8TGiZ48ygoSPofx`, Force Open `SjmKHgI7a5Z9JzBx`, Grapple `PMbdMWc2QroouFGD`, High Jump `2HJ4yuEFY1Cast4h`, Long Jump `JUvAvruz7yRQXfz2`, Reposition `lOE4yjUnETTdaf2T`, Shove `7blmbDrQFNfdT731`, Trip `ge56Lu1xXVFYUnLP`, Disarm `Dt6B1slsBy8ipJu9`
- Knowledge skills: Recall Knowledge `1OagaWtBpVXExToo`, Decipher Writing `d9gbpiQjChYDYA2L`, Identify Magic `eReSHVEPCsdkSL4G`
- Crafting: Repair `bT3skovyLUtP22ME`, Craft `rmwa3OyhTZ2i2AHl`, Identify Alchemy `Q4kdWVOf2ztIBFg1`
- Deception: Create a Diversion `GkmbTGfg8KcgynOA`, Lie `ewwCglB7XOPLUz72`, Impersonate `AJstokjdG6iDjVjE`, Feint `QNAVeNKtHA0EUw4X`
- Diplomacy: Gather Information `plBGdZhqq5JBl1D8`, Make an Impression `OX4fy22hQgUHDr0q`, Request `DCb62iCBrJXy0Ik6`
- Intimidation: Demoralize `2u915NdUyQan6uKF`, Coerce `tHCqgwjtQtzNqVvd`
- Medicine: Administer First Aid `MHLuKy4nQO2Z4Am1`, Treat Disease `TC7OcDa7JlWbqMaN`, Treat Poison `KjoCEEmPGTeFE4hh`, Treat Wounds `1kGNdIIhuglAjIp9`
- Nature: Command an Animal `q9nbyIF0PEBqMtYe`
- Performance: Perform `EEDElIyin4z60PXx`
- Society: Create Forgery `ftG89SjTSa9DYDOD`, Subsist `49y9Ec4bDii8pcD3`
- Stealth: Hide `XMcnh4cSI32tljXa`, Sneak `VMozDqMMuK5kpoX4`, Avoid Notice `IE2nThCmoyhQA0Jn`, Conceal an Object `qVNVSmsgpKFGk9hV`
- Survival: Sense Direction `fJImDBQfqfjKJOhk`, Track `EA5vuSgJfiHH7plD`, Cover Tracks `SB7cMECVtE06kByk` (Subsist also uses Survival)
- Thievery: Palm an Object `ijZ0DDFpMkWqaShd`, Steal `RDXXE7wMrSPCLv5k`, Disable a Device `cYdz2grcOcRt4jk6`, Pick a Lock `2EE4aF4SZpYf0R6H`

**Exploration:** Defend `cYtYKa1gDEl7y2N0`, Detect Magic `Yb0C1uLzeHrVLl7a`, Follow the Expert `tfa4Sh7wcxCEqL29`, Hustle `JuqmIAnkL9hVGai8`, Investigate `EwgTZBWsc8qKaViP`, Scout `kV3XM0YJeS2KCSOb`, Search `TiNDYUGlMmxzxBYU`

**Downtime:** Earn Income `QyzlsLrqM0EEwd7j`, Retraining `24PSsn1SKpUwYA1X`, Long-Term Rest `DXIZ4DHGxhZiWNWb`

**Class/feat actions** (add only when the class or a feat grants them and they are
not already on the sheet): Quick Alchemy `yzNJgwzV9XqEhKc6`, Reactive Strike
`KAVf7AmRnbCAHrkT`, Taunt `4DYFJ4TUsNkgFBDb`, Intercept Attack `vhO1f7oTD2s3Ncg9`.
Find others with `search-compendium` (`pack: "pf2e.actionspf2e"`, `query: ...`).

## Notes

- Adding a lore skill: `create-document` with `documentName: "Item"`, `parent` the
  actor UUID, and `data: {name: "<Topic> Lore", type: "lore", system: {proficient: {value: 1}}}`.
