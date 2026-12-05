# Perceptive flag reference (v6.0.9)

All keys live under `flags.perceptive.` on the document named. Every key ends in `Flag`.
"Default" is what the module uses when the key is absent (often a world setting; see
[settings.md](settings.md)). Read with `get-document-raw {uuid, path:"flags.perceptive"}`.

## Wall (doors) — lock peeking

| Key | Type | Meaning / allowed values | Default when absent |
|---|---|---|---|
| `canbeLockpeekedFlag` | boolean | Door can be lock-peeked | setting `Peekablebydefault` (doors only) |
| `PeekingDCFlag` | number | DC to peek. `0` = no roll; negative = impossible. Only checked while setting `PeekingFormula` is non-empty | setting `PeekingDefaultDC` |
| `LockPeekSizeFlag` | number 0–1 | Gap size as a fraction of the door length | setting `LockpeekstandardSize` |
| `LockPeekPositionFlag` | number 0–1 | Gap position along the door. Only read when `LockPeekSizeFlag` is also present (6.0.9 bug) | setting `LockpeekstandardPosition` |
| `LockPeekingWallIDsFlag` | string[] | IDs of the module's helper walls. MODULE-MANAGED: do not write | `[]` |
| `LockpeekedbyFlag` | string[] | Token IDs peeking now. MODULE-MANAGED | `[]` |

## Wall (doors) — door moving

| Key | Type | Meaning / allowed values | Default when absent |
|---|---|---|---|
| `DoorMovementFlag` | string | `"none"` (normal Foundry door), `"swing"`, `"slide"` | setting `DoorstandardMove` (doors) else `"none"` |
| `PreventNormalOpenFlag` | boolean | Block normal left-click open (only matters for swing/slide doors) | setting `PreventNormalOpenbydefault` |
| `DoorHingePositionFlag` | number | `0` left, `1` right, `2` center | setting `DoorstandardHinge` |
| `DoorSwingSpeedFlag` | number | Degrees per wheel step | setting `DoorstandardSwingSpeed` |
| `DoorSwingRangeFlag` | [number, number] | Min/max swing angle in degrees | setting `DoorStandardSwingRange` (string `"min:max"`, empty = unlimited) |
| `DoorSlideSpeedFlag` | number 0–1 | Fraction of door length per wheel step | setting `DoorstandardSlideSpeed` |
| `DoorSwingStateFlag` | number | Current angle (0–359). Closed at ~0 | -1 |
| `DoorSlideStateFlag` | number 0–1 | Current slide; `1` = closed | 1 |
| `DoormovingWallIDFlag` | string | ID of the helper wall. MODULE-MANAGED | `""` |

## Helper walls (created by the module)

| Key | Type | Meaning |
|---|---|---|
| `isPerceptiveWallFlag` | boolean | Wall was created by Perceptive (moving-door copy or peek gap) |
| `isLockpeekingWallFlag` | boolean | Wall is one of the three lock-peek helper walls |

Never edit or delete these walls. Perceptive creates, syncs and deletes them when the parent door
changes. They are hidden in the wall layer unless setting `showPerceptiveWalls` is on.

## Wall / Token / Tile — spotting (shared)

| Key | Type | Meaning / allowed values | Default |
|---|---|---|---|
| `canbeSpottedFlag` | boolean | Object takes part in spotting | false |
| `RevealwhenSpottedFlag` | boolean | Reveal this object when spotted, even if `MakeSpottedTokensVisible` says no | false |
| `PPDCFlag` | number | Passive perception DC. `-1` = cannot be spotted passively | -1 |
| `PPDiceFlag` | number | d20 face of the stealth roll that set PPDC (used for nat-20/nat-1 degree logic) | -1 |
| `APDCFlag` | number or null | Active perception DC. `-1` = impossible; null/absent = use PPDC | null |
| `PPPLFlag` | number | pf2e: minimum Perception rank to spot passively (0 untrained, 1 trained, 2 expert, 3 master, 4 legendary) | 0 |
| `APPLFlag` | number | Same, for active spotting | 0 |
| `SpottingRangeFlag` | number | Custom spotting range in scene distance units (feet). `-1` = off | -1 |
| `SpottingMessageFlag` | string | Message whispered to whoever spots it | `""` |
| `otherSkillADCsFlag` | object `{<skillKey>: number}` | Active DCs when spotting with a non-Perception skill check. `-1` or absent = impossible. See note below on keys | `{}` |
| `SpottedbyFlag` | string[] | TOKEN IDs (same scene) that have actively spotted it | `[]` |
| `LightLevelFlag` | number | Last computed light level: 0 dark, 1 dim, 2 bright. MODULE-MANAGED | 0 |

Skill keys for `otherSkillADCsFlag`: when a pf2e skill roll is detected, Perceptive looks the DC up
by the 3-letter key from its own table: `acr arc ath cra dec dip itm med nat occ prf rel soc ste sur thi`.
The sheet's "Other active skill DCs" dialog writes keys taken from the system's skill list, which in
current pf2e may be long names (`acrobatics`, ...). Read the stored keys first; when writing by
hand, use the 3-letter keys, because those are what the lookup uses. Values may be stored as strings
(the dialog saves text inputs). Any value `>= 0` is used as the DC, and an empty string `""` passes
that test, so it acts as DC 0. Write numbers, `-1` for impossible.

Spottable objects:
- Walls: only secret doors (`door: 2`). Revealing sets `door: 1`.
- Tiles: must be `hidden: true` and `canbeSpottedFlag: true`. Revealing sets `hidden: false`.
- Tokens: `canbeSpottedFlag: true`. Perceptive only makes a token visible to spotters that would
  otherwise be invisible, so the usual setup is a GM-hidden token (`hidden: true`); stealth rolls
  also add Perceptive-marked Hidden/Undetected conditions. Revealing removes Perceptive's effects
  and sets `hidden: false`.

## Token only

| Key | Type | Meaning | Default |
|---|---|---|---|
| `resetSpottedbyMoveFlag` | boolean | Clear `SpottedbyFlag` when this token moves | setting `resetSpottedbyMovedefault` |
| `LockPPDCFlag` | boolean | pf2e rules: do not reroll the sneak PPDC on move | false |
| `StealthEffectsFlag` | string | Extra effects applied on stealth roll: names or UUIDs separated by `;` | `""` |
| `OverrideWorldSEffectsFlag` | boolean | Use only this token's stealth effects (skip world/system ones) | false |
| `PerceptiveStealthingFlag` | boolean | Module's own stealth "effect" (non-pf2e feature; UI hidden in pf2e) | false |
| `LingeringAPFlag` | array of `[total, d20]` | Stored lingering active perception results. `[]` = none | `[]` |
| `LingeringAPInfoFlag` | object | Info for the lingering AP (roll position, user). MODULE-MANAGED | `{}` |
| `isLockpeekingFlag` | boolean | Token is currently peeking. MODULE-MANAGED | false |
| `VisionChannelsFlag` | object | See below | `{}` |
| `ReceiverFilterFlag` | object `{<VCID>: bool}` | Receiver channels filtered out (switched off) for this token | `{}` |

The token sheet also works on prototype tokens: the same keys under
`prototypeToken.flags.perceptive.` on the Actor.

## Tile only

| Key | Type | Meaning | Default |
|---|---|---|---|
| `TilePerceptiveNameFlag` | string | Name shown in Perceptive dialogs | localized "Tile" |
| `VisionChannelsFlag` | object | Only `Emits` is valid on tiles | `{}` |

## Scene

| Key | Type | Meaning | Default |
|---|---|---|---|
| `SceneBrightEndFlag` | number 0–1 | Scene darkness below this counts as bright | 0.25 |
| `SceneDimEndFlag` | number 0–1 | Scene darkness below this counts as dim | 0.75 |

## Vision channels on objects (`VisionChannelsFlag`)

Shape: `{ "<VCID>": { Emits?, Receives?, ReceiveRange?, ReceiveRangeMin?, Sight?, Movement? } }`
where `<VCID>` is a key of the world setting `VisionChannels`.

| Field | Valid on | Meaning |
|---|---|---|
| `Emits` (bool) | Token, Tile, Wall (door control) | Object is seen through this channel |
| `Receives` (bool) | Token | Token sees this channel. If absent, the channel's `defaultReceiver` applies |
| `ReceiveRange` (number) | Token | Overrides the channel range for this token (-1 = infinite) |
| `ReceiveRangeMin` (number) | Token | Overrides the minimum range |
| `Sight` (bool) | Wall | Wall is see-through for receivers of this channel |
| `Movement` (bool) | Wall | Wall is passable for receivers of this channel |

Actor-level channels: `flags.perceptive.VisionChannelsFlag.<VCID>.Emits|Receives` on the Actor
are merged in for tokens of that actor (this is the "Active Effect" key from the README). The merge
is per VCID: an actor entry for a channel replaces the token's whole entry for that channel.

## Effects

| Key | On | Meaning |
|---|---|---|
| `PerceptiveEffectFlag` | effect/condition Item on actor (pf2e) | Item was applied by Perceptive as a stealth effect |
| `EffectInfoFlag` | same | Extra info. Stored shape: `{pInfos: {Type, EffectInfos: {RollFormula}}, isStealthEffect: true}`. MODULE-MANAGED |

## Actor modifiers (read from `actor.flags.perceptive`)

| Path | Value | Meaning |
|---|---|---|
| `Modifiers.perception.MOD.<Wall|Token|Tile>.<active|passive|skillKey>` | number | Bonus to spot that object type with that check |
| `Modifiers.perception.BEH.<Wall|Token|Tile>.<active|skillKey>` | +1 adv, 0, -1 disadv (or keywords `adv`, `=`, `disadv`) | Roll behaviour for active checks |
| `Modifiers.PDC.Illumination.<0|1|2>` | number | Extra DC modifier for this actor's tokens in dark/dim/bright |

## MATT integration (only with Monk's Active Tile Triggers)

| Key | On | Meaning |
|---|---|---|
| `MATTTriggerTileFlag` | spottable wall or token | Tile UUID or tile ID (same scene) to trigger. If Lock & Key is active, `flags.LocknKey.MATTTriggerTileFlag` is read instead. Only read when the object has a `flags.perceptive` object. Fallback: `flags.monks-active-tiles.entity.id`. A spottable tile always triggers itself |
| `MATTTriggerConditionsFlag.NewlySpotted` | spottable object | `"never"` (default), `"always"`, `"active"`, `"passive"`. The tile is triggered with method `trigger` and landing `PassiveSpot` or `ActiveSpot` |
