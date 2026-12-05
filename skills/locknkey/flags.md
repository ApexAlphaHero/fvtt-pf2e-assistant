# Lock & Key flags (`flags.LocknKey.*`), v5.1.3

Source: `scripts/helpers/LnKFlags.js`, `scripts/settings/LnKSheetSettings.js` and
`scripts/compatibility/LnKCompUtils.js`. "Default" is the value the module uses when the
key is absent. Write numbers as JSON numbers and booleans as true or false.

## Lock flags (Wall door, lockable Token, Tile, container Item)

| Key | Type | Default | Meaning |
|---|---|---|---|
| `LockableFlag` | bool | false (doors always count as true) | The object is a lock. Required for tokens, tiles and containers. |
| `LockedFlag` | bool | false | Locked state of a token, tile or container. Doors ignore it and use core `ds` = 2. |
| `IDKeysFlag` | string | "" | Key IDs. ";" separates alternatives and "&" means several keys are needed together. |
| `UseKeyDialogFlag` | bool | setting `useKeyDialogbydefault` | The player must pick the key or keys in a dialog. Useful for puzzles. |
| `PasskeysFlag` | string | "" | Passwords separated by ";". An empty password never matches. |
| `PasskeyChangeableFlag` | bool | false | A player who knows the password may change it. Only in the popup-menu control scheme, or with the U hotkey. |
| `IdentityKeyFlag` | string | "" | Names or IDs of tokens, actors or users, separated by ";", that open the lock without a key. |
| `LockjammedFlag` | bool | false | Jammed: cannot be picked. With `JamedLockKeyunusable` on, keys do not work either. |
| `LockDCFlag` | number | setting `DefaultPickDC` | Pick DC. Equal to `InfinityThreshold` means the lock cannot be picked; a jammed lock or one with no attempts left also counts as unpickable. |
| `SpecialLPFlag` | string | "" | Names or IDs of the lockpick items that must be used, separated by ";". Replaces `LockPickItem` for this lock. |
| `LockBreakDCFlag` | number | setting `DefaultBreakDC` | Break (Force Open) DC. Equal to `InfinityThreshold` means the lock cannot be broken. |
| `LockCCDCFlag` | number | setting `CustomCircumventDefaultDC` | Custom check DC. Only used if `CustomCircumventName` is set. |
| `requiredLPsuccessFlag` | number | 1 | Pick successes needed (a critical success counts as 2). Ignored outside combat if `onlyCombatMultiSuccess` is on. |
| `currentLPsuccessFlag` | number | 0 | Successes gathered so far. Reset to 0 once `requiredLPsuccessFlag` is reached. |
| `LPAttemptsFlag` | number | setting `defaultLPAttempts` | Pick attempts left. Below 0 means unlimited. Reduced by 1 on each failed pick. |
| `LPAttemptsMaxFlag` | number | setting `defaultLPAttempts` | Maximum attempts, used when attempts are reset. Below 0 means unlimited. |
| `canbeCircumventedFreeFlag` | bool | true | Whether a free circumvention (such as Knock) can open this lock. |
| `LockonCloseFlag` | bool | false | Walls only. The door locks itself when it goes from open to closed. |
| `SoundVariantFlag` | string | setting `DefaultLockSound` | Tokens and tiles (doors use core `doorSound`). One of `off`, `futuristic`, `industrial`, `jail`, `metal`, `shutter`, `sliding`, `stone`, `wood`. |
| `CustomPopupsFlag.LockLocked` | string | "" | Custom text shown when the lock is locked. |
| `CustomPopupsFlag.LocknotPickable` | string | "" | Text shown when picking is impossible. |
| `CustomPopupsFlag.LocknotBreakable` | string | "" | Text shown when breaking is impossible. |
| `CustomPopupsFlag.LockPasskeyTitle` | string | "" | Title of the password dialog. |
| `CustomPopupsFlag.LocknotCustom` | string | "" | Text shown when the custom check is impossible. |
| `CustomPopupsFlag.CharacternotPickpocketable` | string | "" | Text shown when a token cannot be pick pocketed. |

## Tile-only flags

| Key | Type | Default | Meaning |
|---|---|---|---|
| `isOpenFlag` | bool | false | Open (true) or closed (false). |
| `OpenImageFlag` | string (path) | the tile's `texture.src` | Image for the open state. |
| `ClosedImageFlag` | string (path) | the tile's `texture.src` | Image for the closed state. |

Players left-click a tile to open or close it only when its open and closed images differ, and right-click it for the lock controls only when it is lockable.

## Key item flags (Item)

| Key | Type | Default | Meaning |
|---|---|---|---|
| `IDKeysFlag` | string | "" | The IDs this key carries, separated by ";". |
| `RemoveKeyonUseFlag` | bool | false | Use up one key from the stack when it is used. |
| `ReplacementItemFlag` | string | "" | Names or IDs, separated by ";", of items that are used up instead of this lockpick when it would be removed. |
| `PickPocketDCFlag` | number | setting `PickPocketDefaultItemDC` | The item's pick pocket DC modifier. |

Any item with a `LocknKey` flag counts as a key item for the copy and paste menus.

## Character flags (Token, or `prototypeToken.flags.LocknKey` on an Actor; also items)

These are only shown in the sheet when `usePf2eSystem` is off; with system rolls on, pf2e
skills are used instead.

| Key | Type | Default | Meaning |
|---|---|---|---|
| `LPFormulaFlag` | string | "" | Added to this character's lock pick formula. On an item, only the best item in the inventory counts. |
| `LPFormulaOverrideFlag` | bool | false | Replace the world formula instead of adding to it. |
| `LBFormulaFlag` / `LBFormulaOverrideFlag` | string / bool | "" / false | The same for breaking a lock. |
| `CCFormulaFlag` / `CCFormulaOverrideFlag` | string / bool | "" / false | The same for the custom check. In v5.1.3 `CCFormulaOverrideFlag` is never read (a duplicated `case` in `LnKFlags.FormulaOverride`), so custom check formulas always add to the world formula. |
| `PickPocketFormulaFlag` / `PickPocketFormulaOverrideFlag` | string / bool | "" / false | The same for pick pocketing. |
| `LootFormulaFlag` | string | "" | Tokens only. The formula used when someone pick pockets this token. |
| `PickPocketDCFlag` | number or null | the result of `PickPocketDefaultDCFormula`, else `PickPocketDefaultDC` (also used when the value is null) | This token's pick pocket DC. Equal to `InfinityThreshold` means it cannot be pick pocketed. With `AutoUpdatePickPocketDC` on, a perception roll overwrites it. |
| `FreeLockCircumventsFlag` | number | 0 | 1 means the next lock use is a free circumvention. Set by a chat keyword, cleared when used. |
| `RollOptionsFlag.<RollType>.d10CritLimit` | number | 10 | Only used with `CritMethod-d10poolCoD2e`. Not relevant for pf2e. |

## MATT integration flags (lock documents; Monk's Active Tiles active)

| Key | Type | Default | Meaning |
|---|---|---|---|
| `MATTTriggerTileFlag` | string | "" | ID of a Tile **on the same scene** (a plain id, not a UUID) to trigger. If MATT's own door trigger (`flags.monks-active-tiles.entity.id`) is set, that takes priority. |
| `MATTTriggerConditionsFlag.<UseType>` | string | `never` | When to trigger. The use types are `LockuseKey`, `LockusePasskey`, `LockuseFree` (allowed values `never`, `always`, `failure`, `success`) and `LockusePick`, `LockuseBreak`, `UsePickPocket` (these also allow `critfailure`). |

The tile is triggered with the method `trigger` and the landing set to the use type name.
That only happens when the module itself runs the lock use.
