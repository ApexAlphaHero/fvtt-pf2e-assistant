# Lock & Key settings (`LocknKey.*`), v5.1.3

Source: `scripts/settings/LnKSettings.js` and `lang/en.json`. Defaults are the pf2e
defaults. Always read the live values with `get-settings {"module":"LocknKey"}`. Change a
world setting with `set-setting {"module":"LocknKey","key":"<key>","value":<v>,"reason":"..."}`.
"Reload" means a page reload is needed before the change takes effect.

## World: general and keys

| Key | Type | Default | Effect |
|---|---|---|---|
| `useGMquickKeys` | bool | true | Turns on the GM mouse shortcuts: Ctrl+right-click copies IDs, Ctrl+left-click pastes them, Alt+right-click toggles a token or tile lock. |
| `allowTileLocking` | bool | true | Tiles can be locks. Reload. |
| `allowLocking` | bool | true | Players may lock with a matching key. Unlocking is always allowed. |
| `startasLocked` | bool | false | The locked state of an object when the module makes it lockable. |
| `LockDistance` | number | 15 | Reach for player interactions, in scene distance units (e.g. feet). Below 0 means unlimited. |
| `UseArmReachDistance` | bool | false | Use the Arms Reach module's distance. Only shown when that module is active. |
| `DefaultLockSound` | string | `off` | Sound set: `off`, `futuristic`, `industrial`, `jail`, `metal`, `shutter`, `sliding`, `stone` or `wood`. New doors also get a matching core `doorSound`. |
| `alwaysopenOwned` | bool | true | Owners can open their own locked tokens. |
| `allowallInteractions` | bool | false | Allow pick, break, custom and pick pocket even when the DC is impossible. |
| `showinteractionDCs` | bool | false | Show the DCs in the interaction menu. |
| `showallLockInteractions` | bool | false | Always list every interaction in the menu. |
| `preventUseinPause` | bool | true | Players cannot use locks while the game is paused. |
| `useKeyDialogbydefault` | bool | false | The default for `UseKeyDialogFlag`. |
| `autoKeyuse` | bool | true | Registered, but nothing in v5.1.3 reads it. |
| `KeyItemtype` | string | `equipment` | The item type for keys the module creates. |
| `KeyitemCreationPopup` | bool | true | Show a dialog (name, folder, image) when the GM creates a key. |
| `KeyitemCreationIDOption` | bool | false | Add a custom key ID field to that dialog. |
| `DefaultKeyFolder` | string | "" | The folder name the dialog selects first. |
| `LimitKeyFolders` | bool | false | The dialog only offers the default folder and its subfolders. |
| `defaultKeyImage` | string | `icons/sundries/misc/key-steel.webp` | Hidden. The last image chosen in the key creation dialog, preselected next time. Keys made without the dialog always get the key-steel icon. |
| `UseKeynameasID` | bool | false | A key item's name also counts as one of its IDs. |
| `LnKSettingTypes` | string | `all` | Item types whose "Lock & Key" tab shows the key settings, separated by ";". Containers and `PickPocketItemTypes` types get the tab anyway. |
| `LnKSettingsubTypes` | string | `all` | Hidden in pf2e; not used there. |
| `AutoAcceptIdentityAddition` | bool | false | Accept a player's request to add an identity without asking the GM. |

## World: rolls, DCs and lock picking

| Key | Type | Default | Effect |
|---|---|---|---|
| `usePf2eSystem` | bool | false | "Use system rolls": the pf2e actions Pick a Lock, Force Open and Steal replace the formulas and crit settings. Reload. |
| `CritMethod` | string | `CritMethod-natCrit` | Hidden when system rolls are on. For pf2e-like results, use `CritMethod-natCritpm10` (nat 1/20 and ±10). Other values: `CritMethod-noCrit`, `CritMethod-natCrit-inverse`, and d100, d10 or 3d20 methods for other systems. Changing it rewrites the default DC settings that are below 0 to `InfinityThreshold`. |
| `InfinityThreshold` | number | -1 | A DC equal to this value means impossible. Changing it rewrites the default DC settings that are below 0. |
| `LockPickItem` | string | seven pf2e compendium IDs | The lockpick items, by name or compendium ID, separated by ";" (an item matches if its name, id or compendium source contains an entry). `-` means no item is needed. Empty falls back to the default list. |
| `MentionLockPickItem` | bool | false | Name the lockpick that was used in the chat message. |
| `RemoveLP` | string | `never` | Use up the lockpick: `never`, `always`, `fail` or `critfail`. |
| `RemoveLPoncritFail` | bool | false | Hidden. Replaced by `RemoveLP`. |
| `JamLockonLPcritFail` | bool | false | A critical failure on a pick sets `LockjammedFlag`. |
| `JamedLockKeyunusable` | bool | false | Keys do not work on jammed locks. |
| `defaultLPAttempts` | number | -1 | The default for `LPAttemptsFlag` and `LPAttemptsMaxFlag`. -1 means unlimited. |
| `autoResetAttempts` | string | `off` | Reset attempts to the maximum: `off`, `lockchange` (on any lock toggle) or `lpsuccess` (after a successful pick). |
| `LockPickFormula` | string | `1d20 + @actor.skills.thievery.mod` | The pick roll. Hidden when system rolls are on. |
| `DefaultPickDC` | number | -1 | The default pick DC. The default of -1 means a lock cannot be picked until it has its own DC. |
| `LockBreakFormula` | string | `1d20 + @actor.skills.athletics.mod - 2` | The break roll. Hidden when system rolls are on. |
| `DefaultBreakDC` | number | -1 | The default break DC. |
| `CustomCircumventName` | string | "" | The name of the third check, for example "Hacking". Empty turns it off. Setting it also sets the hidden `CustomCircumventActive`. |
| `CustomCircumventFormula` | string | "" | The custom check roll. The custom check never uses system rolls. |
| `CustomCircumventDefaultDC` | number | -1 | The default custom check DC. |
| `CustomCircumventActive` | hidden | false | Kept in step with `CustomCircumventName`. Do not set it directly. |
| `LockBreakunlockable` | bool | true | A broken token, tile or container lock gets `LockableFlag: false`, so it cannot be locked again. Broken doors stay lockable. |
| `onlyCombatMultiSuccess` | bool | false | `requiredLPsuccessFlag` only applies while combat is running on that scene. |
| `LockCircumventName` | string | "" | Keywords, separated by ";", for free circumvention. A chat message whose flavor equals a keyword, or whose content contains one, grants it. For example: `Knock`. |

## World: pick pocketing

| Key | Type | Default | Effect |
|---|---|---|---|
| `EnablePickpocketing` | bool | true | Turns the feature on. Reload. |
| `PickPocketFormula` | string | `1d20 + @actor.skills.thievery.mod` | The pick pocket roll, when system rolls are off. |
| `PickPocketDefaultDC` | number | -1 | The default token DC. -1 means the token cannot be pick pocketed. |
| `PickPocketDefaultDCFormula` | string | "" | If set, this formula is rolled with `{actor: <target actor>}` as roll data and used as the default DC instead of the setting above. Check any `@actor...` path on a real actor first. |
| `PickPocketDefaultItemDC` | number | 0 | The default per-item DC modifier. |
| `PickPocketDCCritThreshold` | number | 99 | The highest DC that a critical success can still beat. |
| `AutoUpdatePickPocketDC` | bool | false | When someone rolls perception for an actor, the total is stored as `PickPocketDCFlag` on that actor's tokens, but only on tokens the roller has selected. |
| `PickPocketItemTypes` | string | `#currency;armor;backpack;consumable;equipment;kit;shield;treasure;weapon` | Item types that can be stolen. `#currency` means coins. |
| `MaximumPPNumber`, `MaximumPPNumberCrit`, `MaximumPPNumberFail` | number | -1 | The most items that can be taken on a success, a critical success or a failure. -1 means unlimited. |
| `MaximumPPWeight`, `MaximumPPWeightCrit`, `MaximumPPWeightFail` | number | -1 | The same limit by weight, in system units. In v5.1.3 only `MaximumPPWeight` (success) is read: on a critical success or a failure the weight limit is taken from `MaximumPPNumberCrit` / `MaximumPPNumberFail` instead. |
| `PickPocketCooldown` | number (0-10, step 0.1) | 0 | A cooldown per player, in seconds. |
| `deadActorsLootable` | bool | false | Dead tokens can be looted with no roll. Does not apply to Item Piles or loot actors. |
| `lootFilter` | string | `off` | Only allow items inside a container named "Loot": `off`, `ifavailable` or `always`. |
| `PerceptionKeyWord` | string | `Perception` | Not used in pf2e, which detects perception rolls by itself. |
| `MentionPickpocketDetails` | bool | false | Add the target and DC to the chat message. |

## Client settings (each user's browser; `set-setting` cannot change a player's)

| Key | Default | Effect |
|---|---|---|
| `ControlSceme` | `ControlSceme-rightKeys` | `ControlSceme-rightKeys` means right-click plus modifier keys. `ControlSceme-rightPopups` means right-click opens an interaction menu. |
| `MessagePopUps` | true | Show the popup texts over locks. |
| `PlayLockSounds` | true | Play the lock sounds. |
| `FreeCircumventButtonPosition` | `none` | Where the token HUD shows the free circumvention indicator: `none`, `left` or `right`. |
| `dblClicktoLoot` | true | Double-clicking a token the user does not own tries to pick pocket it (not Item Piles or pf2e loot actors). |

## Keybindings (Configure Controls)

These are core keybindings, not settings:
- `UseKey`: K
- `PickLock`: `;`
- `BreakLock`: L
- `ChangePassword`: U
- `PickPocket`: I
- `ToggleLock`, `CopyLock`, `PasteLock` and `CreatenewKey`: no default key, GM only.
- `CustomCheck`: no default key.

These act on the object under the mouse pointer; the player ones fall back to the targeted token. The GM ones act only on the hovered object. The assistant cannot use them.
