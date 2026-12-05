# PF2e Animations reference (v2.20.3)

## Compendiums (pack ids)
| pack id | type | contents |
|---|---|---|
| `pf2e-jb2a-macros.Macros` | Macro | Script macros that Autorec entries call as `Compendium.pf2e-jb2a-macros.Macros.<Name>` |
| `pf2e-jb2a-macros.pf2e-actions` | Item (pf2e) | The `Attack Animation Template (...)` action items read by the hit/miss code, plus PF2e Ranged Combat reload actions per the README (e.g. "Reload Magazine"). Search the pack for anything else; its full contents were not read. |
| `pf2e-jb2a-macros.pf2e-actors` | Actor (pf2e) | Actors; the Dancing Lights macro summons one from it. Contents not read. |
| `pf2e-jb2a-macros.sf2e-actions` / `sf2e-actors` | sf2e only | Not relevant to a pf2e world |

The attack hit/miss code loads `pf2e-jb2a-macros.<system id>-actions`, which is `pf2e-actions` on pf2e.

## Macros in the Macros pack
These are run by AA Autorec entries (the `macro.name` and `macro.args` fields). You cannot execute them.

Acid Flask, Action Counter, Add Effect, Aeon Stone, Arcane Cascade, Bane, Bardic Cantripry, Blacklist Animations, Bless, Blur, Bombs, Bouncing Lightning, Brain Drain, Brain Response, Clumsy, Concealed, Cone Hands, Cone Template, Dancing Lights, Darkness, Dazzling Flash, Dimension Door, Dimension Jumps, Dismiss Selected Token, Drain Bonded Item, Encumbered, Export Autorec JSON, Feral Shades, Grim Tendrils, Harm, Haunting Hymn, Heal, Heat Haze, Humanoid Form, Illusory Disguise, Lightning Bolt, Manifest Eidolon, Mirror Image, Mirror Reflection, Mirror Reflection Animation, Opacity 1, Open AA, Overdrive, Panache, Persistent Conditions, Petrified, Protective Ward, Pummeling Rubble, Quickened, Rage, Rebounding Toss, Resist Energy, Scorching Ray, Soul Siphon, Spiritual Weapon, Stumbling Stance, Sudden Charge, Summon Anything, Tanglefoot, Unleash Psyche, Unseen Servant, Variable Templates, Web.

Five Autorec entries reference `Token Borders`, which is not in this source tree. If those entries error, that is the likely reason.

Macros by dependency:
- `warpgate` (crosshairs, teleports, mutations): Acid Flask, Bardic Cantripry, Bombs, Brain Response, Cone Template, Dimension Door, Dimension Jumps, Dismiss Selected Token, Illusory Disguise, Rebounding Toss, Scorching Ray, Spiritual Weapon, Sudden Charge.
- `foundry-summons`: Dancing Lights, Manifest Eidolon, Mirror Reflection, Summon Anything, Unseen Servant.
- Token Magic FX, used only when the `tmfx` setting is true: Blur, Concealed, Encumbered, Heat Haze, Petrified, Stumbling Stance.
- Reads the `autoAccept` client setting before adding an effect: Add Effect (only macro that does).
- Humanoid Form stores the token's original data in `flags.pf2e.originalData` on the token while the form is active, and removes it when the form ends. Do not delete that flag while the form is active.

## Autorec entry counts shipped (animations/ folder)
| menu | entries |
|---|---|
| ontoken | ~411 |
| melee | ~220 |
| templatefx | ~173 |
| range | ~157 |
| aefx | ~129 |
| preset | 1 |

## Autorec entry shape (stored by AA, in `autoanimations.aaAutorec-<menu>`)
```json
{
  "label": "Abundant Step",
  "menu": "ontoken",
  "macro": { "enable": true, "playWhen": "2", "name": "Compendium.pf2e-jb2a-macros.Macros.Dimension Jumps", "args": "" },
  "primary": { "options": { ... }, "sound": { ... }, "video": { "dbSection": "static", "menuType": "spell", ... } },
  "metaData": { "name": "PF2e Animations", "moduleVersion": "2.20.1", "version": 2201, "label": "Abundant Step", "menu": "ontoken" }
}
```

How the Update menu treats existing entries:
- `metaData.name` of "PF2e Animations" or "PF2e Animation Macros", or `metaData.default`, marks an entry as owned by the module.
- An owned entry is updated when its `metaData.version` is lower than the shipped one.
- An owned entry is removed when it is no longer shipped and its version is lower than the first shipped melee entry's version (or it has `metaData.default`).
- An owned entry whose menu or label is blacklisted is removed too, even if it was edited in AA.
- Any other entry is custom and is kept.

## Summoning and attack template entries
Shipped `ontoken` Autorec entries include `Attack Animation Template (Critical Success|Success|Failure|Critical Failure)`, `Summoning Animation Template`, and `Summoning Animation Template (<spell>)` for e.g. Summon Animal, Summon Undead, Animate Dead and Mirror's Reflection.

## Modifiers Matter labels
To animate a significant modifier, create an AA Autorec entry (any menu) labelled `Modifiers Matter: <modifier name> (<significance>)`, or `Modifiers Matter: <modifier name>` to match any significance. The significance strings come from the pf2e-modifiers-matter module.

## Global helper (`pf2eAnimations`), for explanation only
These are used by the macros: `debug`, `runMacro(name, args, pack)`, `macroHelpers`, `requireModule`, `applyTokenMagic`, `alignmentStringToTraits`, `crosshairs` (needs warpgate), `localize`, `screenshake({intensity,duration,iterations})`, and `blacklistMenu` (the FormApplication class). There is no `game.modules.get("pf2e-jb2a-macros").api`. `window.autorecUpdateFormApplication` is the Update menu class.
