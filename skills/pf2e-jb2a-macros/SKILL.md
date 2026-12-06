---
name: pf2e-jb2a-macros
description: PF2e Animations (module id pf2e-jb2a-macros, "PF2e Animation Macros") is a preset of ~1100 Automated Animations (AA) Autorecognition entries plus helper macros, attack hit/miss animations, summon animations and Sequencer cleanup for pf2e. Use when the GM mentions PF2e Animations, JB2A animations, the "Animations Update" / Update Menu, the Blacklist Menu, "On Hit or Miss" animations, Attack or Summoning Animation Templates, animations lingering on defeated tokens, small-token scale, Token Magic effects, or wants an animation disabled, blacklisted or explained.
---

# PF2e Animations (pf2e-jb2a-macros)

Installed version 2.20.3, active. Requires `sequencer` and `autoanimations` (Automated Animations, "AA") and a JB2A asset module (`jb2a_patreon` or `JB2A_DnD5e`). The README says the module is in maintenance mode.

The module does not store per-document config of its own. It does three things:
1. It ships AA Autorecognition entries. These are saved in **AA's** world settings, not in this module's settings.
2. It ships compendiums (macros, action items, actors) that those entries call.
3. It runs a few hooks at play time.

## What it does in play

- **Autorec preset.** Each spell, action, feat, item or effect name gets an AA Autorecognition entry in one of the menus `melee`, `range`, `ontoken`, `templatefx`, `preset`, `aura` or `aefx`. AA matches item names against entry labels (AA's own matching rules). Entries this module ships carry `metaData.name: "PF2e Animations"` (older ones carry "PF2e Animation Macros"), `metaData.version` (a number, e.g. 2201) and `metaData.moduleVersion`.
- **Animations Update menu** (Settings > PF2e Animations > "Animations Update" > Update Menu, GM only). It compares the shipped `autorec.json` with AA's menus and sorts each entry into one of these groups:
  - **added**: missing from AA's menus.
  - **updated**: a PF2e Animations entry with a lower `metaData.version`.
  - **deleted**: a PF2e Animations entry no longer shipped, with a lower `metaData.version` than the shipped preset (or `metaData.default` set).
  - **custom / ignored**: an entry with the same label but no PF2e Animations metaData. It is never overwritten.
  - **blacklisted**: an existing PF2e Animations entry whose menu or label is blacklisted. It is **removed** from AA's menus on Update. Shipped entries that are blacklisted and not yet in AA are skipped silently and not listed.
  - Entries in AA that this module never shipped and that carry no PF2e Animations metaData are kept untouched (listed only in debug mode).

  The Update button only appears when at least one of the added, updated, deleted, custom or blacklisted lists is non-empty. Opening the menu itself changes nothing; it is a preview until Update is clicked.

  Clicking Update calls `AutomatedAnimations.AutorecManager.overwriteMenus(..., {submitAll:true})`. If `autoUpdate` is true, the menu opens by itself for the GM on the first load after a module version change. That change is tracked in the `version-previous` setting.
- **"On Hit or Miss" animations.** On every pf2e/sf2e `attack-roll` chat message, the client of the user who posted it plays an item named `Attack Animation Template (Critical Success|Success|Failure|Critical Failure)`. It uses the degree of success and handles rerolls. It takes these items from the rolling actor first, then from the compendium `pf2e-jb2a-macros.pf2e-actions`. With `randomHitAnims` on, failure and critical-failure animations land off-target. `disableHitAnims` turns the whole feature off.
- **Sneak Attack.** A damage roll whose flavor contains "Sneak Attack" plays the AA animation of the actor's item named exactly `Sneak Attack`.
- **Persistent damage, regeneration and fast healing.** Persistent damage rolls, and messages whose flavor contains "Received regeneration" or "Received fast healing", run the compendium macro `Persistent Conditions`.
- **Aeon Stones.** Any update to an item whose name contains "Aeon Stone" (equipping, investing, unequipping, or any other change) plays its AA animation on the actor's first active token, with workflow `invested`, `equipped` or `false`.
- **Defeated tokens.** If `killAnimationsOnKill` is on, setting a combatant to `defeated` ends all Sequencer effects on its token. If `killAnimationsOnKillNotify` is also on and the token had Sequencer effects, it shows a notification.
- **Foundry Summons integration** (optional module `foundry-summons`, hook `fs-postSummon`). After a summon it looks among the summoner's **action** items for one whose name contains `Summoning Animation Template (<summoned token name>)`, then `Summoning Animation Template (<spell name>)`, then one named exactly `Summoning Animation Template`, and plays that item through AA. If none exists, it asks AA to play by the name `Summoning Animation Template (<spell name>)`, which matches a shipped Autorec entry (e.g. `Summoning Animation Template (Summon Animal)`). It also registers a Dancing Lights colour wrapper with Foundry Summons.
- **PF2e Modifiers Matter integration** (optional module `pf2e-modifiers-matter`). When a modifier changed a roll's outcome, it plays the AA entry labelled `Modifiers Matter: <modifier name> (<significance>)`, or failing that `Modifiers Matter: <modifier name>`.
- **Token Magic FX.** Some macros (Concealed, Encumbered, Petrified, Blur, Heat Haze, Stumbling Stance) use TMFX filters, but only when the `tmfx` setting is true.
- **Effect prompts.** The `Add Effect` macro asks before adding an effect item to the actor when its Autorec macro args set `ask`; each user's client setting `autoAccept` skips that prompt.
- It also registers Sequencer presets `pf2eAnimations.breathe`, `pf2eAnimations.orbit` and `pf2eAnimations.fade`, and the global helper object `pf2eAnimations`.

See [reference.md](reference.md) for the compendiums, the macro list and the Autorec entry shape.

## Data model

### This module's settings (all keys under `pf2e-jb2a-macros`)
Do not assume values. Read them with `get-settings {"module":"pf2e-jb2a-macros"}`.

| key | scope | type / default | effect |
|---|---|---|---|
| `autoUpdate` | world | Boolean, true | Opens the Animations Update menu for the GM after a module update. |
| `killAnimationsOnKill` | world | Boolean, true | Ends Sequencer effects on a token when its combatant is marked defeated. |
| `killAnimationsOnKillNotify` | world | Boolean, true | Shows a notification when that happens. |
| `disableHitAnims` | world | Boolean, false | Turns off "On Hit or Miss" attack animations. |
| `randomHitAnims` | world | Boolean, false | Makes miss and critical-miss animations land off-target. |
| `autoAccept` | **client** | Boolean, false | Adds macro effects without asking. Applies per browser. |
| `smallTokenScale` | world | Number 0.2-3, step 0.1, default 0.8 | Scale that macros assume for Small creatures. It is hidden in the UI and forced back to 0.8 on GM load while the pf2e setting `tokens.autoscale` is on. get-settings may show its value as `[redacted]`. |
| `tmfx` | world | Boolean, false | Lets macros use Token Magic FX. It is hidden unless `tokenmagic` is active, and reset to false on load if `tokenmagic` is inactive. |
| `debug` | **client** | Boolean, false | Turns on console logging, shows the hidden dummy-NPC folder, and replaces the metaData notification with a metadata editor that needs `warpgate`. |
| `blacklist` | world | Object `{menu: string[], entries: string[]}`, default `{menu:[],entries:[]}` | Read only by the Update menu. See below. |
| `version-previous` | world | String | Last module version seen. Internal; do not edit. |
| `dummyNPCId-folder`, `-tiny`, `-medium`, `-large`, `-huge`, `-garg` | world | String id, "" | Legacy internal storage. Do not edit. |

Settings menus, which only open in the module's UI: `autorecUpdate` (the Update Menu) and `blacklistMenu` (the Blacklist Menu, GM only).

### `blacklist` shape
- `menu`: names of whole AA menus to skip. The UI checkboxes write `melee`, `range`, `ontoken`, `templatefx`, `preset` and `aefx`. `aura` also works if you set it directly, but no `aura` entries are shipped.
- `entries`: exact Autorec labels. Matching is case-sensitive and exact. The UI splits on commas and trims spaces.
- The blacklist does nothing on its own. It takes effect the next time the GM runs the Update menu:
  - Blacklisted entries are no longer added or updated.
  - Existing PF2e Animations entries that are blacklisted are **dropped** from AA's menus on Update, even if the GM edited them in AA. To keep an edited entry, it must lose its PF2e Animations metaData (only the debug metadata editor does that), not be blacklisted.
  - Custom entries (labels without PF2e Animations metaData) are never touched.

### Document flags
This module keeps no persistent flags on actors, items, tokens or scenes that matter to you.
- `User.flags.pf2e-jb2a-macros.displayedWelcomeMessage` (boolean) only controls the one-time welcome whisper. update-document refuses User documents; leave it alone.
- `flags.pf2e-jb2a-macros.outOfRange` exists only on temporary warpgate crosshair data and is never saved.
- Per-item animation overrides are **AA's** flags (`flags.autoanimations`), not this module's. Change them in AA's item animation tab.

### Where the animations actually live
AA world settings `autoanimations.aaAutorec-melee`, `-range`, `-ontoken`, `-templatefx`, `-preset`, `-aura` and `-aefx`. Each is an array of entries with `label`, `menu`, `primary`, `macro`, `soundOnly`, `metaData`, and so on. These arrays are very large.

## Inspecting

- Check the module and its dependencies: `list-modules {"activeOnly":true}`. Look for `sequencer`, `autoanimations`, `jb2a_patreon` or `JB2A_DnD5e`, and the optional `foundry-summons`, `pf2e-modifiers-matter`, `tokenmagic` and `warpgate`.
- Read the settings: `get-settings {"module":"pf2e-jb2a-macros"}`.
- See whether an animation exists for something:
  1. Call `get-settings {"module":"autoanimations"}` and look for an `aaAutorec-<menu>` entry whose `label` matches the item name.
  2. If the result is too big, say so and tell the GM to open AA's Autorecognition menu and search there.
  3. An entry with `metaData.name` "PF2e Animations" came from this module. Anything else is custom.
- Find the template items:
  - `search-compendium {"query":"Attack Animation Template","pack":"pf2e-jb2a-macros.pf2e-actions"}`
- See whether an actor overrides the hit/miss or summon animation: call `get-actor {"actor":"<name>","includeItems":true}` and look for items named `Attack Animation Template (...)` or `Summoning Animation Template...`.
- Find a compendium macro: `search-compendium {"query":"Humanoid Form","pack":"pf2e-jb2a-macros.Macros"}`, then `get-document {"uuid":"<uuid>"}`.

## Changing things

Every set-setting call shows the GM an approval dialog. Give a clear `reason`.

- Turn off attack hit/miss animations:
  `set-setting {"module":"pf2e-jb2a-macros","key":"disableHitAnims","value":true,"reason":"Disable PF2e Animations 'On Hit or Miss' attack animations"}`
- Make misses land off-target: `{"module":"pf2e-jb2a-macros","key":"randomHitAnims","value":true,...}`
- Keep animations on defeated tokens: `{"key":"killAnimationsOnKill","value":false}`. Silence only the notice: `{"key":"killAnimationsOnKillNotify","value":false}`.
- Stop the Update menu from opening after updates: `{"key":"autoUpdate","value":false}`.
- Small-creature scale: `{"key":"smallTokenScale","value":1}`. This only lasts while pf2e `tokens.autoscale` is off; otherwise the GM's next load resets it to 0.8.
- Token Magic FX: `{"key":"tmfx","value":true}`. This only works while `tokenmagic` is active.
- Blacklist:
  1. Read the current value first.
  2. Send the **whole** object back with your change merged in:
     `set-setting {"module":"pf2e-jb2a-macros","key":"blacklist","value":{"menu":["aefx"],"entries":["Rage","Bless"]},"reason":"Blacklist PF2e Animations entries Rage, Bless and the Active Effects menu"}`
  3. Tell the GM to open Settings > PF2e Animations > Animations Update > Update Menu and click Update (or use "Save and Update Animations" in the Blacklist Menu). Until then nothing changes in play. Warn first that blacklisted labels already in AA will be deleted from AA's menus.
- Change hit/miss animations for everyone: the GM edits the Autorec entries `Attack Animation Template (Critical Success)`, `(Success)`, `(Failure)` and `(Critical Failure)` in AA's Autorecognition menu. A later Update with a newer shipped version overwrites these edits.
- Per-actor hit/miss animation:
  1. Copy the four templates onto the actor with `add-from-compendium {"actor":"<name>","uuids":["<uuid of Attack Animation Template (Success)>", ...],"reason":"Per-actor attack animations"}`.
  2. The GM then edits each copied item's animation in AA's item tab. You cannot set AA's animation config safely with update-document; it is AA's schema.
  3. Copy all four. If the actor has 1-3, the module adds the compendium items as fallback, but the actor's copies win when both exist.
- Per-summon animation: add an **action** item named `Summoning Animation Template (<summoned token name or spell name>)` to the summoner, e.g. `create-document {"documentName":"Item","parent":"<summoner actor uuid>","data":{"name":"Summoning Animation Template (Wolf)","type":"action"},"reason":"Custom summon animation for Wolf"}`. The item plays through AA, so it needs a matching Autorec entry label or an AA config the GM sets in AA's item tab. Without such an item, the shipped Autorec entry `Summoning Animation Template (<spell name>)` plays if it exists.
- `autoAccept` and `debug` are **client** settings. set-setting changes only the browser running the fvtt-pf2e-assistant module. Tell players to toggle these in their own Configure Settings.

### Only the module's or AA's UI can do this
- Running the Animations Update (the merge into AA's menus).
- Creating or editing Autorec entries, their sounds, macros and arguments. Use AA's Autorecognition menu.
- The debug metadata editor.

Do not try to write `autoanimations.aaAutorec-*` with set-setting. The arrays are huge, and a partial write can wipe a menu.

## Module commands
One read-only command is proposed: `preview-autorec-update`. It returns what the Update menu would add, update, delete, list as custom (kept), or remove as blacklisted, without applying anything. Use it, if it shows up in `list-module-commands {"module":"pf2e-jb2a-macros"}`, before you tell the GM to click Update:
`run-module-command {"module":"pf2e-jb2a-macros","command":"preview-autorec-update","args":{},"reason":"Preview PF2e Animations update"}`

## Pitfalls
- Most animations are triggered by **name matching** in AA. Renamed or homebrew items get no animation until someone adds an Autorec entry or an item-level AA config.
- Hit/miss, Sneak Attack and persistent-damage animations run on the client of the user who **posted** the chat message. Their target is the message's pf2e target, otherwise that user's targets. If no token is found (no speaker token and nothing controlled), nothing plays.
- Missing JB2A, `sequencer` or `autoanimations`, or versions below sequencer 3.6.10 or autoanimations 4.2.60, give permanent error notifications on load.
- Several macros (crosshairs and teleport: Dimension Door, Dimension Jumps, Bombs, Acid Flask, Scorching Ray, Sudden Charge, Spiritual Weapon, Illusory Disguise, Bardic Cantripry and others) need the `warpgate` module active. On v14 warpgate may be missing or unsupported. If one of these animations errors, check `list-modules` first.
- Summon macros (Summon Anything, Dancing Lights, Unseen Servant, Manifest Eidolon, Mirror Reflection) need `foundry-summons`.
- The Modifiers Matter hook assumes a targeted token. Rolls without a target may throw a console error and play nothing.
- After a module version change, entries stay stale until the GM runs the Update menu. Custom entries with the same label block shipped updates for that label.
- Setting changes take effect on the next trigger. No reload is needed, except `tmfx` and `smallTokenScale`, which the GM's next load can force back.
- The actor folder whose id is stored in `dummyNPCId-folder` is hidden from the Actors directory unless the GM has `debug` on. Do not delete it.
- You cannot run the module's macros (`pf2eAnimations.runMacro` and the compendium macros). They need the module UI, AA, or a user action.

Source: https://github.com/MrVauxs/pf2e-jb2a-macros at tag 2.20.3 (commit 72eeff403eb9721a7bd6a3d265b5a98fb257cd92), files module/*.js, templates/blacklist.hbs, animations/, build/macros/, languages/en.json. Setting keys were checked against a live world.
