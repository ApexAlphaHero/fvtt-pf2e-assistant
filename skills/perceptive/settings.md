# Perceptive settings reference (v6.0.9)

Read current values with `get-settings {"module":"perceptive"}`. That returns nothing while the module
is inactive. Change world settings with `set-setting`. Client settings (scope `client`) belong to
each browser; `set-setting` only changes them in the GM's browser, so tell players to change their own
in Configure Settings. "Reload" means `requiresReload: true`: the module reads the value once at
startup, so every connected client must refresh (F5) before it takes effect.

Visibility in the settings window depends on other settings and on the system. Several keys are hidden
from the UI in pf2e or when `UsePf2eRules` is on, but they are still registered and still read
(e.g. `applySystemStealthEffect`).

## General / walls (world)

| Key | Type | Default | Notes |
|---|---|---|---|
| `activateWallFeatures` | bool | true | Reload. Turns lock peeking and door moving on or off as a whole |
| `SplitInteractionDistances` | bool | false | Reload. Use `PeekingDistance` and `MovingDistance` instead of `InteractionDistance` |
| `InteractionDistance` | number | 10 | Max distance (scene units) for door interactions; -1 unlimited |
| `PeekingDistance` | number | 10 | Used when split |
| `MovingDistance` | number | 10 | Used when split |
| `UseArmsreachDistance` | bool | false | Only with Arms Reach active |
| `UsePf2eRules` | bool | false | Reload. pf2e only. See SKILL.md "pf2e rules" |
| `showPerceptiveWalls` | bool | false | Debug: show helper walls in the wall layer |
| `recreatePerceptiveWalls` | bool | false | Debug: recreate helper walls on scene load |

## Lock peeking (world)

| Key | Type | Default | Notes |
|---|---|---|---|
| `Peekablebydefault` | bool | false | Default for `canbeLockpeekedFlag` on doors |
| `LockpeekstandardSize` | number 0–1 | 0.05 | Default gap size |
| `LockpeekstandardPosition` | number 0–1 | 0.5 | Default gap position |
| `StopPeekonMove` | bool | false | Stop peeking as soon as the token moves |
| `GMConfirmPeeking` | bool | false | GM must confirm every peek |
| `PeekingFormula` | string | "" | Roll formula for peeking with a DC (empty = off). Hidden in UI under pf2e rules |
| `PeekingDefaultDC` | number | 0 | Default `PeekingDCFlag` for new doors (0 = no roll) |

## Door moving (world)

| Key | Type | Default | Notes |
|---|---|---|---|
| `DoorstandardMove` | string | "none" | `none`, `swing`, `slide` |
| `PreventNormalOpenbydefault` | bool | false | |
| `DoorstandardHinge` | number | 0 | `0` left, `1` right, `2` center |
| `DoorstandardSwingSpeed` | number | 5 | degrees per step |
| `DoorStandardSwingRange` | string | "" | `"min:max"` in degrees, empty = unlimited |
| `DoorstandardSlideSpeed` | number | 0.05 | fraction of door per step |

## Spotting — master switch and GM controls (world)

| Key | Type | Default | Notes |
|---|---|---|---|
| `ActivateSpotting` | bool | false | Reload. Without it no roll detection, no spotting, no sheet fields |
| `SimulatePlayerVision` | bool | false | GM uses the same spotting calculation as players for hidden tokens (tokens only) |
| `GMSpotconfirmDialogbehaviour` | string | "off" | `off`, `playersonly`, `always`: GM confirm dialog after perception rolls |
| `ShowfailuresinGMconfirm` | bool | false | |
| `MacroSeekBehaviour` | string | "never" | pf2e: `never`, `incombatonly`, `always`. When it applies, only Perceptive's Seek macros count; ordinary Perception and other-skill spotting rolls are ignored |
| `ForceInvertIgnoreRollKey` | bool | false | Force all clients to "rolls count only while the Ignore Roll key is held" |
| `GMReciveInformationWhisper` | bool | true | Whisper spotting info to the GM |

## Spotting — rules and automation (world)

| Key | Type | Default | Notes |
|---|---|---|---|
| `AutomateTokenSpottable` | bool | false | Clears `canbeSpottedFlag` when a token's stealth is reset or revealed, and keeps it in step with Perceptive stealthing |
| `AutoRerollPPDConMove` | bool | true | pf2e rules only: meant to reroll the sneak PPDC when the token moves (per-token lock `LockPPDCFlag`). In 6.0.9 the stored formula is read from the wrong key, so no reroll happens |
| `CritMethod` | string | "CritMethod-natCrit" | `CritMethod-noCrit`, `CritMethod-natCrit`, `CritMethod-natCritpm10`. Hidden under pf2e rules |
| `resetSpottedbyMovedefault` | bool | false | Default for `resetSpottedbyMoveFlag` |
| `MakeSpottedTokensVisible` | string | "never" | `never`, `always`, `incombatonly`, `outcombatonly`: reveal spotted objects for everyone |
| `RevealAllies` | string | "never" | Same choices; for allied tokens |
| `LingeringAP` | string | "off" | `off`, `always`, `outofcombatonly` |
| `LingeringAPRadius` | number | -1 | feet from roll position; -1 unlimited |
| `LingeringAPDuration` | number | -1 | seconds; -1 unlimited |
| `RevealSpottedDooronClick` | bool | false | Player click on spotted secret door turns it into a normal door |
| `disableSpottableMATTTiles` | bool | false | Only with MATT active |

## Spotting — rolls and formulas (world)

| Key | Type | Default | Notes |
|---|---|---|---|
| `PassivePerceptionFormula` | string | system default ("" in pf2e) | Not used in pf2e: passive perception = `actor.system.perception.dc` |
| `PassivePerceptionProficiencyPath` | string | `system.perception.rank` (pf2e) | |
| `ActivePerceptionProficiencyPath` | string | `system.perception.rank` (pf2e) | |
| `PerceptionKeyWord` | string | "Perception" | Only for systems without auto-detection (not pf2e) |
| `StealthKeyWord` | string | "Stealth" | Same |
| `AutoStealthDCbehaviour` | string | "both" | `off`, `both`, `activeonly`. Not used under pf2e rules |

## Spotting — effects (world)

| Key | Type | Default | Notes |
|---|---|---|---|
| `applySystemStealthEffect` | bool | false | pf2e: add the system Hidden (hide) or Undetected (sneak/other) condition on stealth rolls. UI hidden while `UsePf2eRules` is on, still read |
| `usePerceptiveStealthEffect` | bool | false | Module's own stealth "effect". Hidden in pf2e |
| `PerceptiveStealthFriendliesvisible` | bool | false | Hidden in pf2e |
| `syncEffectswithPerceptiveStealth` | bool | false | Effect-module integration |
| `customStealthEffects` | string | "" | Effect names or UUIDs, `;`-separated, applied on stealth roll |
| `customPerceptionEffect` | string | "" | Same, applied on perception roll |

## Spotting — ranges (world)

| Key | Type | Default | Notes |
|---|---|---|---|
| `SpottingRange` | number | -1 | feet; -1 unlimited |
| `SpottingConeRange` | number | 0 | extra 90° cone range in front of tokens |
| `ApplyRange` | string | "never" | `never`, `always`, `activeonly`, `passiveonly`, `incombatonly`, `outcombatonly` |
| `UseBordertoBorderRange` | bool | false | |
| `StandardVisionDirection` | number | 0 | `0` bottom, `90` left, `180` top, `270` right |
| `RangePDCModifier` | string | "0/0" | `"DCincrement/RangeIncrement"` |
| `Range3DCalculation` | bool | false | |

## Spotting — illumination (world)

| Key | Type | Default | Notes |
|---|---|---|---|
| `IlluminationPDCModifier` | array of 3 numbers | [0,0,0] | DC modifiers for dark, dim, bright. Setting it also updates hidden `useSpottingLightLevels` |
| `UseIlluminationPDCModifierforAP` | bool | true | |
| `IlluminationAPDCBehaviour` | array of 2 strings | ["=","="] | Dim, bright: `advantage`/`adv`/`+`, `normal`/`=`, `disadvantage`/... Hidden under pf2e rules |
| `Light3Dcalc` | bool | false | |
| `useSpottingLightLevels`, `useLightAdvantageSystem` | bool | false | Internal, auto-maintained. Do not set |

## Spotting — sounds and images (world)

| Key | Type | Default |
|---|---|---|
| `SpottedSound` | string (file path) | "" |
| `SpottedSoundVolume` | number 0–2 | 1 |
| `SpotterImagePing` | string (image path) | "" |
| `SpotterImagePingDuration` | number (s) | 1 |

## Vision channels (world)

| Key | Type | Default | Notes |
|---|---|---|---|
| `ActivateVCs` | bool | false | Reload |
| `VisionChannels` | object | {} | Channel definitions, hidden setting edited in the VC menu. Shape below |
| `SimulateVCPlayerVision` | bool | false | GM sees what the selected token sees through channels |
| `VCRange3DCalc` | bool | false | |
| `vRequiredOrBehaviour` | bool | false | OR instead of AND for "required to see" channels |
| `ShowVCIDs` | bool | false | Show VCIDs in the menu |

`VisionChannels` value: `{ "<VCID>": { Name, Color, RequiredtoSee, SeethroughWalls, Range, RangeMin,
RangeFormula, EffectFilter, EffectFilterColor, Transparency, defaultReceiver } }`.
Defaults for a new channel: `Name "Vision Channel"`, `Color "#ffffff"`, `RequiredtoSee false`,
`SeethroughWalls false`, `Range -1` (infinite), `RangeMin 0`, `RangeFormula ""`, `EffectFilter null`
(`off`, `outline`, `outline_waves`, `glow`; plus `TMfog TMelectric TMtransform TMflood TMadjustment
TMblur` with Token Magic FX), `EffectFilterColor "#000000"`, `Transparency 1`, `defaultReceiver false`.
VCID is a 16-character random ID.

## Compatibility (world, shown only when the other module is active)

`DFredsEffectsIntegration` (Reload), `CPREffectsIntegration` (Reload), `Vision5eIntegration`,
`StealthyIntegration`: all bool, default false. None apply to a pf2e world without those modules.

## Client settings (each user's own browser)

| Key | Type | Default |
|---|---|---|
| `followTokens` | bool | false |
| `followonControl` | bool | true |
| `MessagePopUps` | bool | false |
| `moveDoorControls` | bool | false |
| `SpeedDoorMovefactor` | number | 3 |
| `InvertIgnoreRollKey` | bool | false |
| `IlluminationIconPosition` | `none`/`left`/`right` | none |
| `LingeringAPIconPosition` | `none`/`left`/`right` | none |
| `PDCInputPosition` | `none`/`left`/`right` | none |
| `SpottingPingDuration` | number 0–10 s | 0 |
| `WhisperPerceptionResult` | bool | false |
| `WhisperLingeringAPremoval` | bool | false |
| `SpottedTokenTransparency` | number 0–1 | 0.5 |

## Keybindings (Configure Controls)

`MousePeekLock` (default Ctrl; Ctrl+right-click a door to peek), `PeekLock` (O, peek the hovered
door), `MouseMoveDoor` (mouse wheel on a door control), `MouseMoveDoorFast` (Alt+wheel),
`MoveDoorLeft`, `MoveDoorRight`, `ToggleTokenFollowing`, `IgnoreRoll` (Alt: roll is not
counted for spotting), `resetStealthSelected` (reset stealth data of owned selected tokens),
`EditHoveredDoor` (GM: open the hovered door's config).
