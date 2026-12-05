---
name: perceptive
description: Perceptive (module id "perceptive") is a Foundry VTT vision module covering lock peeking through doors, swinging or sliding doors, camera token following, spotting hidden tokens, secret doors and tiles with passive or active Perception against stored DCs, and vision channels. Use when a GM mentions Perceptive, Spot Invisible, spotting, passive or active perception DCs, "can be spotted", "spotted by", secret door spotting, lock peeking, peek DC, swinging or sliding doors, vision channels or VCs, lingering active perception, or Perceptive flags or settings.
---

# Perceptive v6.0.9 on Foundry v14 / pf2e 8.7.1

**It may be installed but not active.** Before relying on any of this, call
`list-modules {"activeOnly": true}` and check for `perceptive`.

While it is inactive its flags are inert data, `get-settings {"module":"perceptive"}` returns
nothing, and the API and module commands below do not exist. You cannot activate a module: tell
the GM to use Game Settings > Manage Modules, then reload. You may still write `flags.perceptive.*`
to prepare a scene, but say that nothing will happen until the module is active.

Flag and setting namespace: `perceptive`. Full references:
- [flags.md](flags.md): every flag key, its type, allowed values and default.
- [settings.md](settings.md): every setting key, which need a reload, the vision-channel shape and
  the keybindings.

## What it does in play

Each feature has its own master switch. Every switch below needs a reload of all clients.
- **Lock peeking** and **door moving** need `activateWallFeatures` (default on).
- **Spotting** needs `ActivateSpotting` (default off).
- **Vision channels** need `ActivateVCs` (default off).

1. **Lock peeking (doors).**
   - A player Ctrl+right-clicks a peekable door, or presses O while hovering it. The token then
     sees through a small gap in the door.
   - Peeking stops on the same input, or when the token leaves the interaction distance.
   - A token can peek only one lock at a time.
   - If the door has a non-zero `PeekingDCFlag` and `PeekingFormula` is non-empty, a roll is
     needed. Under `UsePf2eRules`, that roll is a pf2e Seek against the DC.
   - `GMConfirmPeeking` makes the GM approve each peek.
   - Perceptive builds the gap from 3 hidden helper walls.
2. **Door moving.**
   - Doors with `DoorMovementFlag` `"swing"` or `"slide"` open step by step. Players turn the mouse
     wheel over the door control. Alt+wheel moves the door faster.
   - Perceptive keeps one hidden helper wall in sync with the moved door.
   - `PreventNormalOpenFlag` stops players (not the GM) from opening the door with a normal
     left-click.
   - Locked doors (`ds: 2`) do not move.
3. **Token following.** This is client-only. With the `followTokens` client setting, or its
   keybind, the camera follows the selected tokens. It stores nothing in the world.
4. **Spotting ("Spot Invisible").** Objects with `canbeSpottedFlag: true` can be spotted:
   - GM-hidden tokens
   - hidden tiles
   - secret doors (`door: 2`)

   Spotting happens on each player's client, for that player's selected tokens:
   - **Passive.** The object shows up when the spotter's passive value meets the object's
     `PPDCFlag`, adjusted for illumination and range. In pf2e the passive value is the actor's
     Perception DC (`system.perception.dc`), not a formula.
   - **Active.** A Perception roll is compared with each object's `APDCFlag`. Objects that pass get
     the spotter's token ID added to their `SpottedbyFlag`, and stay visible to that spotter.
   - **Other skills.** Other pf2e skill checks can also spot, using `otherSkillADCsFlag.<3-letter
     skill>` (by default every skill is "impossible").
   - **Revealing.** When something is spotted it can also be revealed for everyone. This depends on
     `MakeSpottedTokensVisible`, `RevealAllies` and the per-object `RevealwhenSpottedFlag`.
     Revealing does three things: it removes Perceptive's stealth effects, sets `hidden: false`
     on tokens and tiles, and turns secret doors into normal doors (`door: 1`).
   - **GM confirmation.** `GMSpotconfirmDialogbehaviour` makes the GM confirm in a dialog.
   - **Stealth rolls.** A stealth roll makes the rolling token spottable, clears its
     `SpottedbyFlag`, writes new DCs and applies stealth effects. "pf2e rules" below has the
     details.
5. **Vision channels (VCs).** The GM defines channels in the VC menu. That is the world setting
   `VisionChannels`, opened with a button in Configure Settings.
   - Tokens, tiles and door controls can **emit** on a channel.
   - Tokens can **receive** a channel.
   - Walls can be see-through (**Sight**) or passable (**Movement**) for receivers.
   - A channel can be "required to see", can see through walls, and can have a range, a colour, a
     filter and a transparency.
   - Typical use: ghosts that only tokens with a "spirit sight" channel can see.

The module also ships a Macro compendium `perceptive.perceptive`. It includes "Seek: 30-Foot Cone
[Template]" and vision-channel helper macros. You cannot run macros; tell the GM to run them.

## pf2e rules (`UsePf2eRules`, reload)

Read the value with get-settings first.

**When it is ON:**
- **Which stealth rolls count.** Only pf2e **Hide** and **Sneak** action rolls count. The chat
  message must carry the roll option `action:hide` or `action:sneak`. A plain Stealth skill check
  is ignored.
- **What a counted roll writes:**
  - `PPDCFlag` = roll total
  - `PPDiceFlag` = d20 result
  - `APDCFlag` = the actor's Stealth DC
- **Conditions applied.** If `applySystemStealthEffect` is on, Hide applies the pf2e Hidden
  condition and Sneak applies Undetected. Both are marked with `flags.perceptive.PerceptiveEffectFlag`.
- **Passive spotting.** Uses pf2e degrees of success. The PPDC and its d20 are checked against the
  spotter's Perception DC.
- **On a normal success or failure,** Undetected is downgraded to Hidden. Only a critical result
  removes it entirely.
- **APDC is overwritten.** For character, npc and familiar tokens, every token update resets
  `APDCFlag` to the actor's current Stealth DC. Hand edits to APDC on those tokens do not last.
- **Sneak DC reroll.** With `AutoRerollPPDConMove` on, the code tries to reroll a sneaking
  token's PPDC from the stored roll formula whenever it moves (`LockPPDCFlag: true` on the token
  opts out). In 6.0.9 the formula is stored at `EffectInfoFlag.pInfos.EffectInfos.RollFormula` on
  the effect but read from `EffectInfoFlag.RollFormula`, so the reroll does not happen. Do not
  promise it.

**When it is OFF:** any pf2e stealth check counts. `AutoStealthDCbehaviour` decides what is written:
- `both` (default): PPDC and APDC both become the roll total.
- `activeonly`: only APDC becomes the roll total.
- `off`: nothing is written.

`MacroSeekBehaviour` (`never` / `incombatonly` / `always`) controls when ordinary Perception rolls
and other-skill spotting rolls are ignored. When it applies, only Perceptive's own Seek macros
count. Stealth rolls are not affected by it.

## Inspecting with the tools

1. Is it active? `list-modules {"activeOnly": true}`.
2. Read the settings (only works when the module is active): `get-settings {"module":"perceptive"}`.
   Check `ActivateSpotting`, `UsePf2eRules`, `activateWallFeatures`, `ActivateVCs` and
   `MakeSpottedTokensVisible`. Never assume their defaults.

3. Find objects that have Perceptive data on the current scene:

   ```
   list-placeables {"type":"walls","flag":"perceptive"}
   list-placeables {"type":"tokens","flag":"perceptive"}
   list-placeables {"type":"tiles","flag":"perceptive"}
   ```

   - Doors are walls with `door` 1 (door) or 2 (secret).
   - The module's helper walls also carry the `perceptive` namespace. They have `door: 0` and
     `flags.perceptive.isPerceptiveWallFlag: true`. Skip them; list-placeables shows only the
     namespace, so read the flags with get-document-raw if in doubt.

4. Read one object's data:

   ```
   get-document-raw {"uuid":"Scene.<sid>.Token.<tid>","path":"flags.perceptive"}
   ```

   The same call works for `Scene.<sid>.Wall.<wid>` and `Scene.<sid>.Tile.<id>`. Also read the
   top-level fields: `hidden` for tokens and tiles, `door` and `ds` for walls.

5. Turn the IDs in `SpottedbyFlag` into names. They are TOKEN IDs on the same scene. Use
   `list-placeables {"type":"tokens"}` and match the IDs.

6. Read scene illumination limits: `get-document-raw {"uuid":"Scene.<sid>","path":"flags.perceptive"}`.
   The keys are `SceneBrightEndFlag` (default 0.25) and `SceneDimEndFlag` (default 0.75).

7. Read the vision channel definitions: get-settings, then the key `VisionChannels`. It is an
   object keyed by VCID. Each channel's `Name` is its display name.

8. Read Perceptive's stealth conditions on a pf2e actor: `get-actor {"actor":"<name or id>"}`.
   Look in the conditions list for Hidden or Undetected. To confirm that Perceptive added one, read
   `get-document-raw` on the condition item with `path: "flags.perceptive"` and look for
   `PerceptiveEffectFlag: true`.

## Changing things with the tools

Every write below needs GM approval. Give a clear `reason`. Use dot-paths under
`flags.perceptive.`. Set whole values, not partial objects. Arrays and objects are replaced as a
whole.

### Make a hidden token spottable

```
update-document {"uuid":"Scene.<sid>.Token.<tid>","reason":"Make the goblin scout spottable (passive DC 20, active = its Stealth DC)",
 "changes":{"hidden":true,"flags.perceptive.canbeSpottedFlag":true,"flags.perceptive.PPDCFlag":20,
            "flags.perceptive.APDCFlag":null,"flags.perceptive.SpottedbyFlag":[]}}
```

- `APDCFlag: null` means "use the PPDC".
- `-1` on either DC means "cannot be spotted that way".
- Under pf2e rules, APDC on character, npc and familiar tokens is overwritten with the actor's
  Stealth DC (see above). For those tokens, only set PPDC.

### Secret door that can be spotted

Applies to a wall with `door: 2`.

```
update-document {"uuid":"Scene.<sid>.Wall.<wid>","reason":"Secret door, passive DC 25, active DC 20, trained Perception needed",
 "changes":{"flags.perceptive.canbeSpottedFlag":true,"flags.perceptive.PPDCFlag":25,
            "flags.perceptive.APDCFlag":20,"flags.perceptive.PPPLFlag":1,"flags.perceptive.APPLFlag":1}}
```

- PPPL and APPL are the minimum Perception rank: 0 untrained, 1 trained, 2 expert, 3 master,
  4 legendary.
- To reveal the door to everyone yourself, use `{"door":1}`. This is what Perceptive does on
  reveal.

### Hidden tile that can be spotted

```
update-document {"uuid":"Scene.<sid>.Tile.<id>","reason":"Spottable tripwire tile",
 "changes":{"hidden":true,"flags.perceptive.canbeSpottedFlag":true,"flags.perceptive.PPDCFlag":18,
            "flags.perceptive.TilePerceptiveNameFlag":"Tripwire","flags.perceptive.SpottingMessageFlag":"You notice a thin wire across the corridor."}}
```

### Other per-object spotting fields

Set any of these alongside the fields above:
- `SpottingRangeFlag`: range in feet (`-1` = off).
- `RevealwhenSpottedFlag`: `true` reveals this object when it is spotted.
- `resetSpottedbyMoveFlag` (tokens): clear `SpottedbyFlag` when the token moves.
- `otherSkillADCsFlag`: replace the whole object, e.g. `{"thi":22,"sur":-1}`, using 3-letter pf2e
  skill keys and numbers. Never write `""`: an empty string counts as DC 0. See
  [flags.md](flags.md).

### Mark a token as spotted, or reset spotters

- **Mark as spotted:** read `SpottedbyFlag`, then write the extended array:
  `{"flags.perceptive.SpottedbyFlag":["<spotterTokenId>", ...]}`.
- **Reset spotters:** `{"flags.perceptive.SpottedbyFlag":[]}`.
- **Fully un-stealth a token yourself:**
  1. `update-document` with `{"hidden":false,"flags.perceptive.SpottedbyFlag":[],"flags.perceptive.canbeSpottedFlag":false}`.
  2. `remove-condition` the Hidden or Undetected condition on its actor.

### Lock peeking on a door

```
update-document {"uuid":"Scene.<sid>.Wall.<wid>","reason":"Allow peeking through this lock",
 "changes":{"flags.perceptive.canbeLockpeekedFlag":true,"flags.perceptive.PeekingDCFlag":0,
            "flags.perceptive.LockPeekSizeFlag":0.05,"flags.perceptive.LockPeekPositionFlag":0.5}}
```

- `PeekingDCFlag: 0` means no roll.
- A negative value makes peeking impossible, but only while the `PeekingFormula` setting is
  non-empty. With an empty formula no roll is made and every DC (negative too) is ignored.
- Peeking only works on a closed door. Set `LockPeekSizeFlag` whenever you set
  `LockPeekPositionFlag`: in 6.0.9 the position flag is only read if the size key is present.

### Swinging or sliding door

```
update-document {"uuid":"Scene.<sid>.Wall.<wid>","reason":"Make this a swinging door",
 "changes":{"flags.perceptive.DoorMovementFlag":"swing","flags.perceptive.DoorHingePositionFlag":0,
            "flags.perceptive.DoorSwingSpeedFlag":10,"flags.perceptive.DoorSwingRangeFlag":[0,90],
            "flags.perceptive.PreventNormalOpenFlag":true}}
```

- Hinge values: `0` left, `1` right, `2` center.
- For a slide, use `"DoorMovementFlag":"slide"` and `"DoorSlideSpeedFlag":0.1` (fraction of the
  door per step).
- `"none"` turns movement off.
- Do not write `DoorSwingStateFlag`, `DoorSlideStateFlag` or the helper-wall ID flags. Close the
  door with `{"ds":0}` instead. Perceptive resets the state and the helper wall itself.

### Vision channels

1. Get the VCID from the `VisionChannels` setting.
2. Write on the object:
   - Token sees a channel: `{"flags.perceptive.VisionChannelsFlag.<VCID>.Receives":true}`.
   - Token, tile or door is seen through a channel:
     `{"flags.perceptive.VisionChannelsFlag.<VCID>.Emits":true}`.
   - Wall is transparent or passable for receivers:
     `{"flags.perceptive.VisionChannelsFlag.<VCID>.Sight":true,"flags.perceptive.VisionChannelsFlag.<VCID>.Movement":true}`.
   - Per-token range override: `ReceiveRange` and `ReceiveRangeMin` (numbers).
3. To give a channel to every token of an actor, write the same keys on the Actor:
   `Actor.<id>` with `flags.perceptive.VisionChannelsFlag.<VCID>.Receives`. An Active Effect with
   that attribute key also works.

New channels are best made in the VC menu. With `set-setting` you must send the complete
`VisionChannels` object, with every existing channel plus the new one, using the shape in
[settings.md](settings.md). Sending fewer channels deletes the ones you left out.

### Scene illumination limits

```
update-document {"uuid":"Scene.<sid>","reason":"Treat darkness below 0.4 as bright for Perceptive",
 "changes":{"flags.perceptive.SceneBrightEndFlag":0.4,"flags.perceptive.SceneDimEndFlag":0.8}}
```

### Settings

```
set-setting {"module":"perceptive","key":"MakeSpottedTokensVisible","value":"incombatonly","reason":"..."}
```

- Choices for that key: `never`, `always`, `incombatonly`, `outcombatonly`.
- `IlluminationPDCModifier` takes an array of 3 numbers (dark, dim, bright), e.g. `[2,1,0]`.
- After changing a setting marked "Reload" in [settings.md](settings.md), tell the GM that every
  client must refresh.

## Running checks so Perceptive sees them

Perceptive reacts to roll chat messages on the client that **sent** them, and applies them to that
client's **selected** tokens of the rolling actor. A `roll-check` you make comes from the GM's
browser, so:
- Ask the GM to select the spotter's or sneaker's token first. If nothing is selected, the roll
  changes nothing.
- Perception: `roll-check {"actor":"Valeros","check":"perception","secret":true}`. Without
  `UsePf2eRules`, `roll-check {"actor":"Kyra","check":"stealth"}` sets the stealth DCs.
- Under `UsePf2eRules`, a plain stealth check does nothing. The player, or the GM, must use the
  pf2e Hide or Sneak action, from the actions list or a macro. Otherwise write the DCs directly
  with update-document.
- Holding the Ignore Roll key (Alt) while a roll is made makes Perceptive skip it. The client
  setting `InvertIgnoreRollKey` reverses this.

## Module commands

These exist only when installed and Perceptive is active; check with
`list-module-commands {"module":"perceptive"}`. Both need the GM to be viewing the scene that
holds the documents.
- `is-spotted-by {object, spotter, ignoreRange?}`: read-only. Calls `api.isSpottedby`. `true`
  means one of:
  - the spotter's token ID is already in the object's `SpottedbyFlag`;
  - the object's PPDC (plus its stored light-level modifier and any range modifier) is at most
    the spotter's passive Perception (pf2e: Perception DC);
  - for a token or tile, nothing hides it (not GM-hidden, not Perceptive-stealthing, no
    invisible/hidden ActiveEffect status).

  It uses the spotter's `SpottingRangeFlag` or the `SpottingRange` setting even when `ApplyRange`
  is `never`. It does not use pf2e degrees of success or `PPDiceFlag`, and objects with
  `PPPLFlag` > 0 only count through `SpottedbyFlag`. Under `UsePf2eRules` it can therefore differ
  from what a player sees. Say so when you report the result.
- `light-level {token}`: read-only. Calls `api.LightingLevel` at the token's centre: 0 dark,
  1 dim, 2 bright, from the scene limits, lights and darkness regions (and elevation if
  `Light3Dcalc` is on). It also returns the stored `LightLevelFlag`, which is what DC modifiers
  actually read.

## Pitfalls

- **Spotting is computed on each client.** You cannot see what a given player currently sees.
  - Stored facts: `canbeSpottedFlag`, the DCs and `SpottedbyFlag`.
  - Passive visibility is recalculated live from the player's selected tokens, light, range and
    walls.
- **Helper walls.** Walls with `isPerceptiveWallFlag` or `isLockpeekingWallFlag` belong to the
  module. Never edit or delete them, and do not count them as real walls. They are invisible in
  the wall layer unless `showPerceptiveWalls` is on.
- **Doors only.** Lock peeking and door moving are for normal doors (`door: 1`). Door spotting
  only matters for secret doors (`door: 2`). Revealing turns a secret door into `door: 1`.
- **Defaults.** Many door flags fall back to world settings when absent. An absent flag is not
  "off". Check the default in [flags.md](flags.md).
- **pf2e senses.** A spotter with darkvision (pf2e senses) treats dark and dim as bright.
  Low-light vision treats dim as bright. This changes illumination DC modifiers.
- **Proficiency paths.** The pf2e proficiency path settings default to `system.perception.rank`.
  In 6.0.9 the code reads `PassivePerceptionProficiencyPath` for active checks and
  `ActivePerceptionProficiencyPath` for passive checks, so it reads them the wrong way round.
  Keep both settings the same.
- **Peek rolls under pf2e rules.** The "Peeking formula" field is hidden in the settings window
  when `UsePf2eRules` is on, but a peek roll still needs `PeekingFormula` to be non-empty. If peek
  DCs never trigger, check that setting with get-settings.
- **Lock & Key.** When Lock & Key is active, the MATT trigger tile ID is
  read from `flags.LocknKey.MATTTriggerTileFlag`, not from Perceptive's own flag. Either way the
  object must also have a `flags.perceptive` object, and a spottable tile always triggers itself.
- **GM must be online.** Players' active-spotting results, peeks and door moves are sent to a GM
  client, and the pf2e APDC overwrite runs there. With no GM connected they do nothing.
- **UI only.** Tell the GM to use the module's UI for: the VC menu, the token HUD controls
  (illumination icon, lingering AP indicator, PDC input), the GM spot-confirm dialog, and player
  interactions (peeking, wheel-moving doors, clicking spotted secret doors).
- **Lingering active perception.** With `LingeringAP` on, a token's last Perception result is kept
  in `LingeringAPFlag` and reapplied as the token moves. To clear it, set
  `{"flags.perceptive.LingeringAPFlag":[]}`, or tell the GM to use the token HUD.

Source: https://github.com/Saibot393/perceptive, tag v6.0.9 (commit abc4aca572ee8babe14a5f589d079154d718eed1).
