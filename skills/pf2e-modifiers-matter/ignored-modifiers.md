# PF2e Modifiers Matter 1.16.9: built-in ignore lists

These lists are hardcoded in `scripts/pf2e-modifiers-matter.mjs`. They cannot be edited from the world; the only
user-editable list is the `additional-ignored-labels` setting (matches modifier **labels**, not slugs).
A modifier is never highlighted if any rule below matches it.

## Generic filters (apply to roll mods and DC mods)

1. `enabled === false` or `ignored === true` on the pf2e modifier (pf2e disables non-stacking duplicates, e.g. the
   lower of two status penalties, so only the surviving one is considered).
2. Slug is in IGNORED_MODIFIER_SLUGS (below).
3. Slug is in the Beginner-Mode list (below) and the `enable-beginner-mode` setting is false.
4. Label is in the hardcoded label list (below) or in the `additional-ignored-labels` setting.
5. Slug ends with `-form`, type `untyped`, value >= +5 (battle-form attack replacements).
6. Type `item` whose `source` UUID resolves to an item that is NOT of type `effect` (equipment/feat item bonuses are
   permanent). Item bonuses from Effect items (e.g. a mutagen effect) are still considered.

AC-only extras (strikes): the target's worn armor modifier (slug = armor slug or its base item) and slug
`drakeheart-mutagen` are dropped from DC modifiers.

## IGNORED_MODIFIER_SLUGS (always ignored)

- basics: `base` (also covers Weak/Elite), `proficiency`, `str`, `con`, `dex`, `int`, `wis`, `cha`
- Automatic Bonus Progression: `save-potency`, `defense-potency`, `perception-potency`, `attack-potency`, `potency`
- misc: `bulwark`, `level-bump`, `variant`, `battle-form`, `stylish-combatant`, `simple-firearms-crossbows`,
  `martial-firearms-crossbows`, `advanced-firearms-crossbows`, `doubling-rings`, `doubling-rings-greater`,
  `untrained-improvisation`
- multi-strike penalties: `solar-barrage`, `unstable-flare`, `triangle-shot`, `target-of-opportunity`, `double-slice`,
  `cross-the-final-horizon`, `tag-team`, `dual-finisher`, `double-shot`, `cornered-animal`, `engine-of-destruction`,
  `triple-shot`, `impossible-volley`, `bullet-split`, `zombie-horde`, `heaven-rains-an-ending`, `crane-flutter`
  (note: `stab-and-blast` is deliberately NOT ignored)
- similar non-attacks: `underhanded-assault`, `survey-wildlife`, `diverse-lore`
- monsters: `1-status-to-all-saves-vs-magic`, `cryptid-experimental-augmented`, `kallas-devil-blameless`,
  `mana-wastes-mutant-hulking-form`, `skeleton-lacquered`
- author house rules: `spell-attack-houserule`, `hr-spell-potency`, `hr-spell-attack-progression`,
  `hr-spell-attack-prof-potency-for-arp`

## IGNORED_MODIFIER_SLUGS_EXCEPT_IN_BEGINNER_MODE (highlighted only when Beginner Mode is on)

- fundamental runes: `weapon-potency`, `armor-potency`, `resilient`, `greaterResilient`, `majorResilient`,
  `mythicResilient`, `striking`, `greaterStriking`, `majorStriking`, `mythicStriking`
- sf2e runes/grades: `tracking`, `commercial`, `tactical`, `advanced`, `superior`, `elite`, `ultimate`, `paragon`
- `multiple-attack-penalty`, `armor-check-penalty`, `item-bonus` (bomb "Item Bonus" field)

## Hardcoded ignored labels (exact, case-sensitive)

- pf2e-flatten / PWoL: `Proficiency Without Level`, `1/2 Level Proficiency`, `Half level proficiency`,
  `No level proficiency`
- Mercenary Marketplace Vol 1 ancestry templates: `Ancestral Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma`,
  `Dwarven Constitution`, `Dwarven Wisdom`, `Dwarven Charisma`, `Elven Dexterity`, `Elven Constitution`,
  `Elven Intelligence`, `Gnomish Strength`, `Gnomish Constitution`, `Gnomish Charisma`, `Goblin Dexterity`,
  `Goblin Wisdom`, `Goblin Charisma`, `Keen Eyes (Seek hidden or undetected within 30 feet)`, `Halfling Strength`,
  `Halfling Dexterity`, `Halfling Wisdom`, `Orcish Strength`
- crew templates: `Crew Level Adjustment`, `Crew Skill Adjustment`
- descriptive templates: `Boastful Template`, `Brutish Template`, `Oblivious Template`,
  `Oblivious Template (Circumstance)`, `Slight Template`, `Watchful Template`, `Convalescent Template (Base)`,
  `Convalescent Template (Circumstance Penalty)`, `Feeble Template (Base)`, `Feeble Template (Strength Based)`,
  `Feeble Template (AC)`, `Inept Template (Base)`, `Unlucky Template (Base)`, `Unlucky Template (AC)`,
  `Clumsy Template (Base)`, `Clumsy Template (Reflex)`, `Clumsy Template (AC)`, `Clumsy Template (Dexterity Attacks)`,
  `Foolish Template (Base)`, `Foolish Template (AC)`, `Foolish Template (Wisdom Based)`,
  `Foolish Template (Intelligence Based)`, `Foolish vs. illusion effects`, `Frail Template (Base)`,
  `Frail Template (Constitution Based)`, `Frail Template (AC)`, `Frail Template (Circumstance Penalty)`,
  `Punchable Template (Base)`, `Bold Template (Base)`, `Bold Template (Will)`, `Cunning Template (Base)`,
  `Cunning Template (Perception)`, `Cunning Template (Skills)`, `Hardy Template (Base)`, `Hardy Template (Fortitude)`,
  `Lucky Template (Base)`, `Protective Template (Base)`, `Protective Template (AC)`, `Sorcerous Template (Base)`,
  `Doddering Template (Base)`
- PF2e Workbench undead adjustment: `Ghoul Adjustment`

Note: the -2 off-guard modifier that the module adds itself on Strikes (from the `target:condition:off-guard` roll
option, e.g. flanking) is added after filtering, so ignore labels do not remove it.
