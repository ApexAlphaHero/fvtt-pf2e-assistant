---
name: locknkey
description: Lock & Key (LocknKey) is a Foundry VTT module that puts locks on doors, pf2e loot tokens, Item Piles, tiles and container items, and connects them to key items through shared key IDs. It also handles passwords, identities, lock picking, breaking locks, jammed locks and pick pocketing. Use when a GM mentions Lock & Key, LocknKey, L&K, locked doors or chests, keys, key IDs, lock DC, pick lock, break lock, Force Open, jammed lock, lock passwords, Knock or lock circumvention, pick pocketing or Steal, or wants to inspect or change LocknKey flags or settings.
---

# Lock & Key (LocknKey) v5.1.3 on Foundry v14 / pf2e

Flag namespace and setting namespace: `LocknKey` (case-sensitive). The full flag list is in
[flags.md](flags.md) and the full settings list is in [settings.md](settings.md).

## What it does in play

- **Lockable objects**:
  - Walls with a door (`door` > 0). These are always lockable.
  - pf2e `loot` actor tokens and Item Piles tokens (pile, container or vault). These need
    `LockableFlag: true`.
  - Tiles, if the world setting `allowTileLocking` is on.
  - Container items such as a pf2e backpack. These need `LockableFlag: true`. In pf2e the
    lock controls sit on the container's entry in the actor sheet's inventory (clicks on
    its icon go to the module), and a locked container is forced to stay collapsed
    (`system.collapsed = true` on every update).
- **Locked state**:
  - Doors use core `ds` (0 closed, 1 open, 2 locked).
  - Everything else uses `flags.LocknKey.LockedFlag`.
  - Players cannot open the sheet of a lockable loot token (double-click is blocked) while
    it is locked or out of reach, unless they own it and `alwaysopenOwned` is on.
- **Keys** are ordinary items, created by default with pf2e item type `equipment`. They
  carry `flags.LocknKey.IDKeysFlag`. A key fits a lock when the two share an ID.
- **Player controls**. The client setting `ControlSceme` picks "right-click + key"
  (`ControlSceme-rightKeys`, default) or "right-click popup-menu" (`-rightPopups`, where
  right-click opens a menu of the available actions instead). With right-click + key:
  - Right-click tries, in this order: an identity, a matching key, a stored free
    circumvention, then asks for the password.
  - Shift+right-click picks the lock.
  - Alt+right-click breaks the lock.
  - Hotkeys: K use key, `;` pick lock, L break lock, U change password, I pick pocket.
  - Player actions only work within `LockDistance` (default 15, in scene distance units such
    as feet). Right-click use and pick pocketing are blocked while the game is paused when
    `preventUseinPause` is on.
- **GM controls**:
  - Shift+right-click a lock creates a new key item linked to it. This works whatever
    `useGMquickKeys` is. With `KeyitemCreationPopup` on, a dialog asks for the name,
    folder and image first.
  - These need `useGMquickKeys` on: Ctrl+right-click copies a lock's IDs, Ctrl+left-click
    pastes them, and Alt+right-click a token, tile or container toggles its lock (making it
    lockable first if needed). The GM toggles doors with the core door control.
  - A key item's directory context menu has "copy key IDs" and "paste key IDs".
- **Lock picking**:
  - Needs a lockpick item in the inventory. The `LockPickItem` setting holds names or
    compendium IDs separated by ";" (an item matches when its name, id or compendium
    source contains an entry); the pf2e default is a list of seven compendium IDs, and an
    empty value falls back to that list. Set it to `-` to need no item. A lock's
    `SpecialLPFlag` replaces that list for this lock.
  - The roll uses `LockPickFormula`, or the pf2e Pick a Lock action when `usePf2eSystem`
    is on.
  - Success adds 1 to `currentLPsuccessFlag` and a critical success adds 2. The lock
    toggles when the total reaches `requiredLPsuccessFlag`.
  - A failure uses up one `LPAttemptsFlag`.
  - A critical failure can jam the lock (`JamLockonLPcritFail`) and can use up the
    lockpick (`RemoveLP`).
- **Breaking** (Force Open in pf2e):
  - Uses `LockBreakFormula` against `LockBreakDCFlag`. Breaking only unlocks.
  - With `LockBreakunlockable` on (the default), a broken token, tile or container lock
    gets `LockableFlag: false` and `LockedFlag: false`. Broken doors are only unlocked
    (`ds: 0`); they stay lockable.
- **Custom check**: a third method that is active only when the `CustomCircumventName`
  setting is not empty. It is always rolled with `CustomCircumventFormula`.
- **Free circumvention (Knock)**. This only works when `LockCircumventName` holds keywords;
  it is empty by default in pf2e. A chat message whose flavor equals a keyword, or whose
  content contains one, gives the speaker token `FreeLockCircumventsFlag: 1`. It is used
  when that token's player right-clicks a lock and no identity or key fits; it is
  consumed and unlocks one locked lock, unless the lock has
  `canbeCircumventedFreeFlag: false`. It never locks.
- **Passwords and identities**:
  - `PasskeysFlag` holds passwords separated by ";".
  - `IdentityKeyFlag` holds the names or IDs of tokens, actors or users who may open the
    lock without a key.
- **Pick pocketing** (`EnablePickpocketing`, needs a page reload). A player hovers or
  targets a token and presses I, or double-clicks a token they do not own (client setting
  `dblClicktoLoot`; not Item Piles or pf2e loot actors). The roll is `PickPocketFormula`
  (or the target's `LootFormulaFlag`), or pf2e Steal with system rolls, against the
  token's pick pocket DC. On a success or plain failure a "take inventory" window opens;
  each item's DC modifier and the `MaximumPP*` limits decide what can be taken (on a
  failure only items with a negative modifier that the roll still beats). A critical
  failure opens nothing.
- **MATT** (Monk's Active Tiles, if active):
  - A lock can trigger a tile when it is used. See flags.md, MATT section.
  - The landings are `LockuseKey`, `LockusePasskey`, `LockusePick`, `LockuseBreak`,
    `LockuseFree` and `UsePickPocket`.
  - MATT gets the actions "Lock", "Unlock", "Toggle lock" and "Loot inventory", and the
    filter "Filter by lock state".

## Data model (summary; see flags.md for every key)

Every value is stored at `flags.LocknKey.<Key>`. A flag that is missing falls back to the
default in flags.md. For the DC flags that default is a world setting.

| Document | Main keys |
|---|---|
| Wall (door) | `IDKeysFlag`, `PasskeysFlag`, `IdentityKeyFlag`, `LockDCFlag`, `LockBreakDCFlag`, `LockjammedFlag`, `LockonCloseFlag`, `CustomPopupsFlag.*`, `MATTTrigger*`. The locked state is core `ds`, not a flag. |
| Token (loot or Item Pile) | the lock keys above + `LockableFlag`, `LockedFlag`, `SoundVariantFlag`, `PickPocketDCFlag` |
| Token (character or NPC) | `PickPocketDCFlag`, `LootFormulaFlag`, `FreeLockCircumventsFlag`, and the formula flags (`LPFormulaFlag` and others) |
| Tile | the lock keys + `LockableFlag`, `LockedFlag`, `isOpenFlag`, `OpenImageFlag`, `ClosedImageFlag` |
| Item (key) | `IDKeysFlag`, `RemoveKeyonUseFlag`, `ReplacementItemFlag`, `PickPocketDCFlag` (item DC modifier) |
| Item (container) | `LockableFlag`, `LockedFlag` + the lock keys |

Formats:
- `IDKeysFlag` is a string. ";" separates alternatives. Inside one entry, "&" means
  several keys are needed together. For example, on a lock, `"a1b2;vault&gold"` opens with
  a key that has `a1b2`, or with two keys that have `vault` and `gold`. A key lists the IDs
  it carries, separated by ";". IDs are free text and must not contain ";" or "&". With
  `UseKeynameasID` on, a key's item name also counts as an ID.
- DC values are numbers. A DC equal to the `InfinityThreshold` setting (default `-1`) means
  the method is impossible. Any other value, negative included, is a normal DC.
- `LPAttemptsFlag` and `LPAttemptsMaxFlag` are numbers, and below 0 means unlimited.
  Attempts are reset to the maximum according to `autoResetAttempts`.

## Settings that matter

Always read the current values first with `get-settings {"module":"LocknKey"}`. Do not
assume. The ones that most often explain behaviour:

- `DefaultPickDC`, `DefaultBreakDC` and `CustomCircumventDefaultDC` (default `-1`). A lock
  without its own DC flag uses these. With `-1`, new locks **cannot be picked or broken**
  until a DC is set on the lock.
- `usePf2eSystem` ("Use system rolls"; needs a page reload). On: pick, break and steal use
  the pf2e actions Pick a Lock, Force Open and Steal with real degrees of success, and the
  formula and crit settings are ignored. Off: L&K rolls the formula settings and uses
  `CritMethod`. `CritMethod-natCrit` only crits on a natural 20 or 1;
  `CritMethod-natCritpm10` follows the pf2e ±10 rule.
- `LockPickItem`, `RemoveLP`, `JamLockonLPcritFail`, `JamedLockKeyunusable`,
  `defaultLPAttempts` and `autoResetAttempts` control the lock-picking rules.
- `allowLocking`: whether players may *lock* with a key, password, identity, pick or
  custom check. Unlocking is always allowed.
- `startasLocked`: the starting state of a lock the module makes lockable.
- `LockDistance` sets the reach, in scene distance units (below 0 = unlimited).
- `allowallInteractions` and `showallLockInteractions` show or allow actions even when the
  DC makes them impossible.
- `KeyItemtype` (pf2e default `equipment`) is the item type of keys the module creates.
  The hidden `defaultKeyImage` is only the image preselected in the key creation dialog.
- The pick pocket settings are `PickPocket*`, `MaximumPP*`, `deadActorsLootable` and
  `lootFilter`.
- `autoKeyuse` is registered, but no code in v5.1.3 reads it. Do not promise any effect.

Client-scope settings (`ControlSceme`, `MessagePopUps`, `PlayLockSounds`,
`FreeCircumventButtonPosition`, `dblClicktoLoot`) belong to each user's own browser.
`set-setting` cannot change them for a player. Tell the player to change them in
Configure Settings > Lock & Key.

## Inspect

1. Find the locks on a scene:
   - `list-placeables {"type":"walls","flag":"LocknKey"}`
   - `list-placeables {"type":"tokens","flag":"LocknKey"}`
   - `list-placeables {"type":"tiles","flag":"LocknKey"}`
   Doors without any L&K flag are still lockable. To find them, list walls without the
   flag filter and read each candidate's `door` with `get-document-raw` (`door` > 0 is a
   door).
2. Read one lock:
   `get-document-raw {"uuid":"Scene.<sid>.Wall.<wid>","path":"flags.LocknKey"}`.
   For a door, also read the state with
   `get-document-raw {"uuid":"Scene.<sid>.Wall.<wid>","path":"ds"}` (2 = locked), and the
   door type with `path:"door"`.
3. Find the keys:
   - World items: no tool lists the Items directory, and `search-compendium` only finds
     compendium items. Ask the GM for the key's UUID, then read it with
     `get-document-raw {"uuid":"Item.<id>","path":"flags.LocknKey"}`.
   - Carried keys: `get-actor {"actor":"<name>","includeItems":true}`, then
     `get-document-raw {"uuid":"Actor.<aid>.Item.<iid>","path":"flags.LocknKey.IDKeysFlag"}`.
   - An unlinked token's items are at `Scene.<sid>.Token.<tid>.Actor.<aid>.Item.<iid>`.
4. To explain why a key does not fit, compare the ID strings by hand, using the "&" and ";"
   rules above. Then check `UseKeynameasID`, `LockjammedFlag` + `JamedLockKeyunusable`, the
   distance, and the pause.
5. To explain why a lock cannot be picked, check all of these:
   - the effective DC (the flag, or the default setting) is not the `InfinityThreshold`;
   - `LockjammedFlag` is not true;
   - attempts are left (`LPAttemptsFlag` > 0 or below 0, or `LPAttemptsMaxFlag` below 0;
     a missing flag uses `defaultLPAttempts`);
   - the character has a lockpick item that matches `LockPickItem` or `SpecialLPFlag`.

## Change (all of these show the GM an approval dialog; give a clear reason)

- **Lock or unlock a door**:
  `update-document {"uuid":"Scene.<sid>.Wall.<wid>","changes":{"ds":2},"reason":"Lock the vault door"}`.
  Use `ds:0` to unlock. Doors need no `LockableFlag`. Setting `ds:0` on an *open* door
  (`ds` 1) that has `LockonCloseFlag: true` makes the GM client lock it right away.
- **Make a loot token, Item Pile, tile or container item lockable, and lock it**:
  `update-document {"uuid":"Scene.<sid>.Token.<tid>","changes":{"flags.LocknKey.LockableFlag":true,"flags.LocknKey.LockedFlag":true},"reason":"..."}`.
  For a container use its Item UUID (e.g. `Actor.<aid>.Item.<iid>`). When `LockedFlag`
  changes on an Item Piles token, the GM client locks or unlocks the pile to match.
- **Set DCs on a lock** (numbers):
  `{"flags.LocknKey.LockDCFlag":25,"flags.LocknKey.LockBreakDCFlag":27}`.
  Use `-1` (or whatever `InfinityThreshold` is) for "impossible".
- **Multi-success and attempts**:
  `{"flags.LocknKey.requiredLPsuccessFlag":3,"flags.LocknKey.currentLPsuccessFlag":0,"flags.LocknKey.LPAttemptsFlag":5,"flags.LocknKey.LPAttemptsMaxFlag":5}`.
- **Unjam a lock**: `{"flags.LocknKey.LockjammedFlag":false}`.
- **Password and identities**:
  `{"flags.LocknKey.PasskeysFlag":"mellon;friend","flags.LocknKey.IdentityKeyFlag":"Valeros;<actorId>"}`.
- **Link an existing key to a lock**. Pick an ID, for example a 16-character random string.
  - Append it to the lock's `IDKeysFlag` with ";". Read the old value first and keep it.
  - Do the same on the key item's `IDKeysFlag`.
  - Both are `update-document` calls. A token, tile or container lock also needs
    `LockableFlag: true`.
- **Create a new key in a PC's inventory**:
  `create-document {"documentName":"Item","parent":"Actor.<aid>","data":{"name":"Brass Key","type":"equipment","img":"icons/sundries/misc/key-steel.webp","flags":{"LocknKey":{"IDKeysFlag":"<id>"}}},"reason":"..."}`.
  - Use the item type from the `KeyItemtype` setting.
  - Omit `parent` to create a world item.
  - Then add the same ID to the lock.
  - Set `"RemoveKeyonUseFlag":true` for a one-use key.
- **Remove a value so the default applies again**: `{"flags.LocknKey.-=LockDCFlag":null}`.
  For example, removing `PickPocketDCFlag` resets the pick pocket DC, which is what the
  API's ResetPickPocketDC does.
- **Grant a free circumvention to a token**:
  `{"flags.LocknKey.FreeLockCircumventsFlag":1}` on `Scene.<sid>.Token.<tid>`.
- **Change a setting**:
  `set-setting {"module":"LocknKey","key":"DefaultPickDC","value":20,"reason":"..."}`.
  - Setting `CustomCircumventName` also turns the hidden `CustomCircumventActive` on or off.
  - Changing `CritMethod` or `InfinityThreshold` rewrites the default DCs that are below 0.

## Module commands

Run `list-module-commands {"module":"LocknKey"}` first. Use these commands only if it
lists them:
- `create-key`. Example:
  `run-module-command {"module":"LocknKey","command":"create-key","args":{"lock":"Scene.<sid>.Wall.<wid>","name":"Cellar Key","actor":"Actor.<aid>"},"reason":"Give Valeros the cellar key"}`.
  - It creates a key item and adds the same ID to the lock's `IDKeysFlag`, in one approved
    step.
  - The lock can be a door, a pf2e `loot` actor token or Item Piles token, a tile (with
    `allowTileLocking` on) or a pf2e backpack item. A non-door lock is made lockable if it
    is not already; it then starts locked or unlocked per `startasLocked`.
  - Optional args: `keyId` (no ";" or "&"; a random ID if omitted), `actor` (the key goes
    into that actor's inventory; a world item if omitted), `folder` (a folder ID, for world
    items), `removeOnUse` (bool).
- `offer-loot`. Args: `{"user":"<user id or name>","token":"Scene.<sid>.Token.<tid>"}`.
  - It opens Lock & Key's "take inventory" window on that player's screen for the token's
    items, with no roll, through the same API call MATT's "Loot inventory" action uses.
  - Only item types in `PickPocketItemTypes` are listed, and if the token carries a
    container named "Loot", only that container's contents.
  - The player must be connected. On their client the taker is their selected token
    (preferring one of their assigned character), else a token of their assigned
    character on the scene they are viewing, else any token they own there. Items move
    when the player confirms, done by a GM client.
If the commands are not listed, use the generic payloads above.

## Pitfalls

- **Changing flags or `ds` directly skips the module's side effects**: no lock or unlock
  sound, no popup, no `LocknKey.onLock`, `onunLock` or `LockUse` hooks, and no MATT
  trigger. Only the module's own controls do those (GM Alt+right-click, or a player's
  key, pick or break). Say so when the GM expects a sound or a trigger.
- **Locking a token, tile or container only works with `LockableFlag: true`.**
  `LockedFlag: true` alone is ignored.
- **Tiles**:
  - Setting `isOpenFlag` alone does not swap the image. Also set `texture.src` to
    `OpenImageFlag` or `ClosedImageFlag`; changing either image flag makes the GM client
    apply the image.
  - Players toggle open and closed with a left click, but only when the open and closed
    images differ; a locked tile refuses. The tile HUD button toggles even when the tile
    is locked.
  - Tile locking needs `allowTileLocking`, and changing that setting needs a page reload.
- **Lock on close**: `LockonCloseFlag` only fires when a door goes from open (1) to
  closed (0). Then the GM client locks it.
- **Container locks** (pf2e backpacks): the hotkeys and the "hovered lock" API only reach
  objects on the canvas, so players use containers only from the actor sheet inventory.
  The hook that adds this (`renderActorSheet`, `ul.items[data-item-types="backpack"]`)
  was not tested against the pf2e 8.7.1 sheet.
- **Pick pocketing**: with `usePf2eSystem` on, the pf2e Steal action rolls against the
  token's pick pocket DC. For a dead target, `deadActorsLootable` on skips the roll. With it
  off, v5.1.3 calls `game.settings.get("pf2e.automation.lootableNPCs")` with one argument
  (PickPocketManager.js:83). That is not a valid settings call, so picking a dead pf2e
  token's pocket probably throws an error (F12 console) and does nothing. Not tested.
  Suggest `deadActorsLootable` or MATT "Loot inventory" instead.
- **pf2e system rolls** (`usePf2eSystem` on) call `game.pf2e.actions.pickALock`,
  `forceOpen` and `steal`. This was not tested against pf2e 8.7.1. If a pick or break does
  nothing with system rolls on, ask the GM to check the F12 console, and suggest turning
  the setting off (page reload needed).
- **A GM must be connected.** Players' key, password, pick, break and pick pocket
  requests go over the socket to a GM client, which does the update. Lock on close works
  the same way.
- `PickPocketDCFlag: null` (seen on live tokens) means "use the default", the same as an
  absent key.
- `game.modules.get("LocknKey").api.CheckActorPTokensCompatibility` misspells
  `LockableFLag` in v5.1.3, so it clears `LockedFlag` but never `LockableFlag`.
- **Things only the module's UI can do**:
  - the Key creation dialog;
  - copy and paste of IDs (the buffer is in browser memory);
  - running a pick, break or steal for a player;
  - changing a password as a player;
  - the GM's confirmation dialog for adding an identity.
  The module ships a Macro compendium "Lock & Key" with hovered-lock macros (copy, paste,
  new key, pick lock, pick pocket and others). The assistant cannot run macros.
- `game.modules.get("LocknKey").api.openTIWindowfor` throws away its options
  (`customHeader`, `TakerID`) in v5.1.3, so those options have no effect.
- **v14**: the sheet tab is "L&K" on the Wall, Token, Tile and Prototype Token configs,
  and "Lock & Key" on item sheets. Only GMs get these tabs. Prototype token flags are at
  `prototypeToken.flags.LocknKey.*` on the Actor.

Source: https://github.com/Saibot393/LocknKey, tag v5.1.3 (commit c3dbe3d66a7b5f2749e7cd714363e19c8c92df4c).
