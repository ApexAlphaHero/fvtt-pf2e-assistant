# DAE reference (v14.0.23)

Everything here is DAE's dnd5e behaviour. In this pf2e world DAE never runs: use this only to read leftover data
or answer questions. Source: tposney/dae tag v14.0.23.

## flags.dae on ActiveEffect documents

| Key | Type | Meaning |
|---|---|---|
| `stackable` | `"multi"` \| `"noneName"` \| `"noneNameOnly"` \| `"none"` \| `"count"` \| `"countDeleteDecrement"` | what happens when the effect is applied again; only the arriving effect's value counts |
| `stacks` | number | stack count for `count` / `countDeleteDecrement` |
| `expiryMode` | `"default"` \| `"delete"` \| `"suppress"` | per-effect override of the world expiry action |
| `specialDuration` | string[] | event-based endings; DAE itself only provides `joinCombat`, midi-qol adds the rest |
| `macroRepeat` | `"none"`, `"startEveryTurn"`, `"endEveryTurn"`, `"startEndEveryTurn"`, `"startEveryTurnAny"`, `"endEveryTurnAny"`, `"startEndEveryTurnAny"` | call the effect's macros with `"each"` on turn start/end |
| `enableCondition` | string expression | applied effects: ends (or suppresses) the effect when false |
| `disableCondition` | string expression | disables the effect while true |
| `disabledByCondition` | boolean | set by DAE when an enable condition suppressed it |
| `durationExpression` | string | roll expression in seconds, rolled for the duration on creation |
| `showIcon` | boolean | deprecated; use the core ActiveEffect `showIcon` field |
| `selfTarget`, `selfTargetAlways`, `dontApply`, `disableIncapacitated` | boolean | midi-qol options on the DAE tab |
| `raiseCurrentHp` | string[] | change keys/ids whose max-HP increase also raises current HP |
| `inlineRolls` | `{key, value, totals[]}[]` | transfer effect's stored inline-roll totals |
| `itemData` | Item source data | copy of the originating item, stored on applied effects |
| `itemUuid`, `activity`, `actor` | string uuid | originating item, activity, target actor |
| `transfer` | boolean | DAE's transfer marker |
| `itemMacro`, `activityMacro` | string | macro command resolved for the effect |
| `itemsToDelete` | string[] | uuids of items created by `macro.createItem`, removed when the effect ends |
| `phaseStamped` | boolean | effect saved through DAE's editor; change phases are authoritative |
| `autoCreated` | boolean | status effect DAE created itself (vs. one the user added) |

## flags.dae on other documents

| Document | Key | Meaning |
|---|---|---|
| Item | `macro` | Macro data `{name, type, scope, command, img}`: the DIME item macro (`macro.itemMacro` runs it) |
| Item | `DAECreated` | true on items created by `macro.createItem` |
| Actor | `onUpdateTarget` | array of `{flagName, macroName, origin, sourceTokenUuid, targetTokenUuid, sourceActorUuid, filter, args[]}` |
| Actor | `hpGranted` | record of current HP granted per effect/change |
| Actor | `actorUpdate.<effectId>.<field>` | original values saved by `macro.actorUpdate` for undo |
| Token | `<flagName>` | arbitrary flags written by DAE's `setTokenFlag` helper |
| Macro | `version` | marks macros DAE created |

## Change keys DAE handles (type `custom` unless noted)

- `macro.execute`, `macro.execute.local`, `macro.execute.GM`: `"Macro name or uuid" args`
- `macro.itemMacro` (`.local` / `.GM`), `macro.activityMacro`
- `macro.actorUpdate`: `<actorUuid> <number|boolean|string> "<expression>" <targetField> [undo]`
- `macro.createItem`, `macro.createItemRunMacro`: item uuid, optional `, permanent`
- `macro.tokenMagic`, `macro.CE`, `macro.StatusEffect` (`StatusEffect` is a deprecated alias)
- `flags.dae.deleteUuid`, `flags.dae.deleteOrigin`, `flags.dae.suspendActiveEffect`,
  `flags.dae.onUpdateTarget`, `flags.dae.onUpdateSource`
- dnd5e-specific keys (`system.bonuses.*`, `system.traits.*.all`, `system.attributes.movement.all`, ...) are
  meaningless on pf2e actors.

## Settings (registered only on dnd5e or allowed untested systems; never on pf2e)

All `scope: "world"`.

| Key | Type / choices | Default | Notes |
|---|---|---|---|
| `DependentConditions` | boolean | true | statuses add dependent conditions |
| `noDupDamageMacro` | boolean | false | ignore duplicate DamageBonusMacro |
| `DAETitleBar` | boolean | true | DAE header entry |
| `DIMETitleBar` | boolean | true | DIME header entry |
| `DAEColorTitleBar` | boolean | true | green header icons |
| `DAEAddHalfHealthEffect` | boolean | false | adds a half-health status effect (max HP halved); requires reload |
| `DAEUntestedSystems` | boolean | false | load on unknown systems; pf2e is excluded regardless |
| `ZZDebug` | `none`, `warn`, `debug`, `all` | `none` | console logging |
| `initMacrosOnLoad` | boolean | true | run macros with `"init"` on load; requires reload |
| `disableEffects` | boolean | false | turn off DAE effect processing; requires reload |
| `expireRoundEffectsOnCombatEnd` | boolean | false | when combat ends or a combatant is removed, end applied effects with a round/turn expiry event (not time-unit durations) |
| `expiryAction` | `default`, `delete`, `update` | `default` | Special Duration Expiry Action (`update` = mark expired/disable) |
| `coreExpiryAction` | `update`, `delete`, `none` | `update` | Effect Expiry Action (sets `CONFIG.ActiveEffect.expiryAction`); requires reload |
| `enableAutoMigration` | boolean | false | migrate effects on DAE update; settings UI also has a "Migrate Now" button |
| `atlCompatibility` | `legacy`, `runtime`, `migrate`, `full` | `legacy` | ATL.* key handling; requires reload |
| `migrationVersion` | string | "" | hidden bookkeeping |

The README also lists a "Just Icon" setting; it is not registered in the v14.0.23 source.
