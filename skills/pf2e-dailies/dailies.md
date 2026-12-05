# PF2e Dailies 4.24.0: built-in dailies

Every built-in daily is stored under the prefixed key `dailies.<key>`. That key is used in
`flags.pf2e-dailies.dailies.<key>.<rowSlug>` (saved choices) and in
`flags.pf2e-dailies.disabled.dailies.<key>` (the off switch). A daily appears only when the
character has its trigger item (matched by compendium source id; physical items must be
invested) or its condition passes. Row slugs vary by daily: read the actor's
`flags.pf2e-dailies.dailies.<key>` to see them rather than guessing.

| Key | Trigger (from source) | What it does on Accept |
|---|---|---|
| `adaptive-talent` | Envoy Adaptive Talent (+ Endlessly Adaptive) | Picks feats for the day |
| `ancestral-longevity` | Ancestral Longevity / Expert Longevity | Skill training rule elements on the feat (removes the feat's own rules permanently) |
| `animist` | Apparition Attunement or Animist Dedication (+ Third/Fourth Apparition, Medium, Circle of Spirits, Embodiment of the Balance, Walk the Wilds, Wind Seeker, Monstrous Inclinations, Supreme Incarnation) | Chooses apparitions; builds focus + spontaneous entries, adds spells and lores, records primary vessels |
| `blade-ally` | Blessed Armament (+ Radiant Armament, Armament Paragon) | Chooses weapon and rune; adds rule elements |
| `blooded-dead` | Blooded by the Dead background | Adds rule elements for the chosen option |
| `ceremonial-knife` | Ceremonial Knife feat (needs a knife-group weapon) | Spell for the knife |
| `combat-flexibility` | Combat Flexibility (+ Improved Flexibility) | Temporary fighter feats |
| `commander-tactics` | Commander tactics features (Tactics, Expert/Master/Legendary Tactician, Tactical Excellence, Efficient Preparation) | Picks prepared tactics; stores ids in `extra.dailies.commander-tactics.tactics`; unprepared tactic actions are greyed out on the Actions tab with an Exchange Tactic button |
| `core-memories` | Witchwarper Core Memories (Starfinder) | Skill choice |
| `experimental-spellshaping` | Experimental Spellshaping thesis (level 4+) | Temporary spellshaping feat |
| `familiar` | Character owns a familiar | Adds temporary familiar abilities to the familiar actor; count configurable |
| `mind-smith` | Mind Smith Dedication (+ Malleable Mental Forge, Metallic Envisionment, Runic / Advanced Runic Mind Smithing) | Configures the Mind Weapon (damage, material, runes); alert row if no Mind Weapon |
| `rations` | Rations in inventory | Optionally consume a ration (permanent; not saved as a choice) |
| `root-magic` | Root Magic feat | Picks an ally from the party list; the chat summary links the Root Magic effect for that ally (the module does not apply it) |
| `scroll-adept` | Scroll Adept | Temporary scrolls |
| `servers` | Magical spell-server equipment | Prepares a spell server; flag `extra.dailies.servers` |
| `staves` | Magical staff (weapon or coda equipment) + prepared/spontaneous spellcasting; Staff Nexus, Runelord handled | Prepares staff charges, optional expended prepared slot; flag `extra.dailies.staves` |
| `thaumaturge-tome` | Thaumaturge Tome implement (Initiate/Adept/Paragon, Intense Implement) | Skill rule elements on the tome (removes the tome's non-FlatModifier rules permanently) |
| `trickster-ace` | Trickster's Ace | Chosen spell in a temporary entry |
| `viper-firmware` | Technomancer + Viper firmware | Picks spells from arcane prepared entries or wands; creates temporary spell gem consumables |
| `wandering` | Animist class; one drop row per feat with the `wandering` trait | Replaces each wandering feat with the dropped feat (permanent: the original is deleted, not restored at rest) |
| `warshard` | Warshard Warrior Dedication / Warshard Rune / Transmute Weapon | Weapon material/runes for the day; original material saved in item flag `material` |
| `quick-study` | Quick Study | Lore rule element on the feat |
| `ageless-spirit` | Ageless Spirit | Skill/lore combo as a rule element (removes the feat's own rules permanently) |
| `ancient-memories` | Ancient Memories | Skill/lore combo as a rule element (removes the feat's own rules permanently) |
| `flexible-studies` | Flexible Studies | Skill/lore combo as a rule element (removes the feat's own rules permanently) |
| `ancestral-linguistics` | Ancestral Linguistics | Temporary language |
| `borts-blesing` | Bort's Blessing (equipment; note the key's spelling) | Temporary language |
| `elementalist` | Elementalist Dedication | Resistance (half level) to air/earth/fire/water/metal/wood (removes the feat's non-FlatModifier rules permanently) |
| `proteankin` | Proteankin | Random resistance (half level) to acid/electricity/sonic (removes the feat's non-FlatModifier rules permanently) |
| `esoterica` | Scroll Esoterica / Elaborate / Grand | Temporary scrolls per tier |
| `trickster` | Basic / Expert / Master Scroll Cache | Temporary scrolls per tier |

Custom world dailies use `custom.<key>`. Dailies that other modules register through
`registerCustomDailies` use `module.<key>`.
