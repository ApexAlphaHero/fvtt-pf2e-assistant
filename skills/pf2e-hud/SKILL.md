---
name: pf2e-hud
description: PF2e HUD (module id "pf2e-hud", by Idle/reonZ) replaces and extends the pf2e UI with a Persistent HUD (portrait, shortcut bar, actor sidebars), a click-to-open Token HUD, token hover tooltips with distance and health status, a custom combat tracker with Delay/Join Turn, a dice panel and a world-time bar. Use when the GM mentions PF2e HUD, persistent HUD, token HUD, HUD shortcuts, health status labels, HUD avatar, the HUD combat tracker or delay turn, hiding HUD elements on a scene, or recall knowledge / group perception / random pick from the HUD.
---

# PF2e HUD (pf2e-hud)

Installed version is 2.57.1 (Foundry v14, pf2e 8.7.1). It needs lib-wrapper. Most of what it does is client-side UI. Very little of it is stored in documents.

## What it does in play

The module has seven parts. The source calls each one a "HUD", and its settings key prefix is shown in brackets.

- **Persistent HUD** (`persistent`): a fixed panel on the bottom left or middle of the screen. It shows a portrait/avatar, HP and stats, the effects row, and shortcut slots that work like a hotbar. The shortcut slots come in several sets, and you switch sets with a slider. It also has a menu and opens the actor sidebars. The actor shown is picked by `persistent.selection`: manual (set or pinned by the user), the selected token, or the current combatant. Menu buttons:
  - For every user: Open Compendium Browser, Generate Check Prompt, GM-Screen (players get the player screen page), Select Journal Entry, Calculate Travel Duration, and the party sheet if a party exists.
  - GM only: Roll Group Perception, Open Identify Menu (only when PF2e Toolbelt's identify tool is enabled), Pick Random Target, Select Player Tokens (selects every token on the scene whose actor has a player owner).
- **Token HUD** (`token`): opens on a token after the first or second click. It shows stats, speed and alliance, and opens the same sidebars. It is turned off automatically when the Persistent HUD is in "On Token Selection" mode, unless the Persistent HUD display is "disabled".
- **Sidebars**, opened from either HUD:
  - Actions: strikes, blasts, stances, shields toggle, stowed toggle, Use buttons
  - Items
  - Spells
  - Skills: skill actions and their variants
  - Feats
  - Extras: macros dropped on it, initiative, Rest for the Night, Prepare Dailies (needs PF2e Dailies), Aid, and similar
- **Tooltip** (`tooltip`): hover info on tokens. It shows the distance from the hovered token to the first of: the Token HUD's token, a selected token, a targeted token, the Persistent HUD actor's token, or the user's assigned character's token. It can draw a line to that token and shows a health status label.
- **Combat tracker** (`tracker`): replaces the tracker display. It has health bars, a Delay Turn / Join Turn button, drag reordering, name-visibility toggles and initiative rolls.
- **Dice panel** (`dice`): buttons above the chat input for d4 to d100 and for DC 5 and DC 11 flat checks.
- **Time** (`time`): a world-clock bar. GMs can use its slider to advance time. Players see it only if the pf2e world clock allows players to view it.
- **Foundry sidebar tweaks** (`foundrySidebar`): auto-expand the sidebar, and hide the roll-mode buttons or the format panel in chat.

Two windows hold config of their own:
- **Avatar Editor**: crops, scales, sets a background colour or uses a video for the portrait of a creature.
- **Health Status menu** (world): the labels players see in place of exact HP.

## Data model

The flag namespace is `flags.pf2e-hud`. The module stores data in only the places listed in this section.

### Actor flags

`shortcuts`, `macros` and `avatar` sit on the **world actor**: for an unlinked token the module writes to `token.baseActor`, not to the token's delta. `speed` and `showShields` are written to the HUD's actor, which for an unlinked token is the token's synthetic actor (stored in the token's `delta`).

| Key | Type / values | Written by |
|---|---|---|
| `shortcuts.<userId>.<set>` | sparse array, index = slot, `null` = empty. Each entry is a shortcut object; see [shortcuts.md](shortcuts.md). `<set>` is "1", "2" or "3" | Persistent HUD shortcut bar (drag/drop, Auto-Fill, Copy, Clear) |
| `macros.<userId>` | string[] of Macro UUIDs | Extras sidebar (drop a macro on it) |
| `avatar` | `{src: path (image or video), scale: number (default 1), position?: {x:number,y:number}, color: {enabled: bool, value: "#rrggbb"}}` | Avatar Editor (Save; Clear removes the flag) |
| `speed` | a movement type the actor has (`"land"`, `"burrow"`, `"climb"`, `"fly"` or `"swim"`): the speed shown as the main speed | clicking the speed in a HUD (cycles through the actor's speeds) |
| `showShields` | boolean; read only for characters (other actors always show shield strikes) | Actions sidebar shield toggle |

The Actions sidebar also toggles the pf2e system flag `flags.pf2e.hideStowed` (boolean), which is not in the module's namespace.

### Combatant flag
- `flags.pf2e-hud.delayed` (boolean, `true` or absent) marks a combatant as delayed in the HUD tracker.

### Scene flag
- `flags.pf2e-hud.visible`: a string[] subset of `["persistent","token","tooltip","tracker"]` listing the HUD parts shown on this scene. If the flag is absent, all four are shown. `[]` hides all four.
- The module sets it from the scene config sheet, in the system's settings area, under "Visible HUD Elements". The change applies live on `updateScene`.

### ChatMessage flag
- `flags.pf2e-hud.action` is set on messages the module posts. Values: `"random-pick"`, `"recall-knowledge"`, `"group-perception"`, `"use-resolve"`.

## Settings

Read the current values with `get-settings {"module":"pf2e-hud"}` before you answer, and never assume them. The full table is in [settings.md](settings.md).

Two settings are world-scope:
- `tracker.started` (bool): players see the tracker only once combat has started.
- `tracker.partyAsObserved` (bool): players see exact HP of actors in the Party alliance.

`healthStatusData` (object, world, hidden) holds the health status labels. It is edited through the "Config Health Status" button under Configure Settings > PF2e HUD. Its shape:

```json
{"enabled": true, "dead": "Dead", "full": "Perfectly Fine",
 "entries": [{"label": "At Death's Door", "marker": 1}, {"label": "Not Feeling Good", "marker": 25},
             {"label": "Seen Better Days", "marker": 50}, {"label": "Barely Hurt", "marker": 75}]}
```

- `{}`, the stored default, means: enabled, with the six default English labels above.
- `marker` is a number from 1 to 99 and is the HP percentage at or above which the label applies. `dead` is shown at 0 HP, `full` at max HP.
- If any entry is invalid (missing label, marker outside 1-99), the whole `entries` list is ignored and the default entries are used.
- Entries are sorted by marker. A marker equal to the previous one is bumped up by 1, and an entry that then reaches the next marker is dropped.
- Which viewers see the label in place of numbers: the tracker shows it to viewers who cannot observe the actor; the tooltip shows it to every user whose `tooltip.status` is on.

All other settings are **user-scope**, meaning per client.
- `set-setting` changes them only for the client the assistant acts through, which is the GM's. It cannot change a player's value.
- Players change their own values in Configure Settings > PF2e HUD.
- In `get-settings`, `token.activation` and `token.mode` come back as `"[redacted]"` because of the redaction filter. Ask the GM for their values. Valid values: activation is disabled, first or second; mode is exploded, left or right.

## Inspect

- Check that it is active: `list-modules {"activeOnly":true}` and look for `pf2e-hud` 2.57.1.
- Settings: `get-settings {"module":"pf2e-hud"}`.
- An actor's HUD data: `get-document-raw {"uuid":"Actor.<id>","path":"flags.pf2e-hud"}`. Use the world actor, which `get-actor` or `find-actors` give you. Large shortcut data comes back as an outline. Drill in with paths like `"flags.pf2e-hud.shortcuts.<userId>.1"`.
- Speed flag on an unlinked NPC token: `get-document-raw {"uuid":"Scene.<s>.Token.<t>","path":"delta.flags.pf2e-hud"}`.
- Scene visibility: `get-document-raw {"uuid":"Scene.<id>","path":"flags.pf2e-hud.visible"}`. If it is missing, all HUD parts are visible.
- Delayed combatants: `world-info` gives the combat. Then use `get-document-raw {"uuid":"Combat.<c>.Combatant.<id>","path":"flags.pf2e-hud"}`.

User ids for the shortcut and macro keys are not returned by the tools. Match the `<userId>` keys you see against the users in `world-info`, or ask.

## Change

Every change below goes through approval, so give a clear `reason`.

- **Hide HUD parts on a scene**, here showing only the tracker and tooltip:
  `update-document {"uuid":"Scene.<id>","changes":{"flags.pf2e-hud.visible":["tracker","tooltip"]},"reason":"Hide persistent/token HUD on this scene"}`
  To restore the default: `{"flags.pf2e-hud.-=visible": null}`.
- **Tracker world options**: `set-setting {"module":"pf2e-hud","key":"tracker.started","value":true,"reason":"..."}`. The same form works for `tracker.partyAsObserved`.
- **Health status labels**: `set-setting {"module":"pf2e-hud","key":"healthStatusData","value":{...shape above...},"reason":"..."}`.
  - To turn the labels off: `{"enabled": false}`. The missing fields fall back to defaults.
  - Players' trackers and tooltips refresh on change.
- **Reset a portrait**: `update-document {"uuid":"Actor.<id>","changes":{"flags.pf2e-hud.-=avatar":null},"reason":"..."}`.
  - To set one: `{"flags.pf2e-hud.avatar":{"src":"path/to/img.webp","scale":1,"color":{"enabled":false,"value":"#000000"}}}`. Leave out `position`, which centres the image ("contain").
  - Fine cropping can only be done in the Avatar Editor, opened from the Persistent HUD menu "Edit Avatar".
- **Main speed shown**: `{"flags.pf2e-hud.speed":"fly"}` on the actor. For an unlinked token, write it to the token's `delta.flags.pf2e-hud.speed`. Delete it with `{"flags.pf2e-hud.-=speed": null}` (or `delta.flags.pf2e-hud.-=speed` on the token).
- **Clear a user's shortcuts** on an actor: `{"flags.pf2e-hud.shortcuts.-=<userId>": null}`. To clear one set: `{"flags.pf2e-hud.shortcuts.<userId>.-=<set>": null}`.
  - Do not hand-write shortcut entries. Building them needs item ids, slugs and spellcasting slot data. Tell the GM to drag items, actions or spells onto the bar, or to use Auto-Fill (NPCs) or Copy User Shortcuts in the shortcut menu.
  - Warn before Auto-Fill: it replaces that user's whole `shortcuts.<userId>` object with only set "1", so sets "2" and "3" are lost.
- **Extras sidebar macros**: set `flags.pf2e-hud.macros.<userId>` to an array of Macro UUIDs. Normally the user drags a macro onto the Extras sidebar.
- **Delay marker**: `{"flags.pf2e-hud.delayed": true}` on a combatant only shows the marker.
  - The "Join Turn" step moves the combatant after the current turn and advances the turn. It runs only when the user clicks the button in the HUD tracker.
  - Prefer telling the GM to use the button. If asked to reorder by hand, set the combatant's `initiative` with `update-document` on `Combat.<c>.Combatant.<id>` and remove the flag with `{"flags.pf2e-hud.-=delayed": null}`. This does not advance the turn.

## Module commands

Use `list-module-commands {"module":"pf2e-hud"}` to see which reviewed commands are installed. Use them in place of manual steps when present:
- `list-stances`
- `toggle-stance`
- `roll-recall-knowledge`
- `roll-group-perception`
- `random-pick`

They wrap the module's API, `game.hud.api`. That API is not on `game.modules.get("pf2e-hud").api`.

Notes on these commands:
- Recall Knowledge uses the GM client's single targeted NPC for DCs. With such a target and no `statistic`, it rolls the NPC's identification skills plus the actor's lores. The card is whispered/blind to the GM unless pf2e's metagame "secret checks" setting is on.
- Group perception and random pick use the GM's selected creature tokens (random pick only counts player-owned or party creatures). If none are selected, they use the party members. Both need the GM's canvas to be loaded.
- Random pick targets the picked token on the GM's client (clearing other targets) and pans to it; `whisper: true` whispers the card to GMs.
- Stances can only be toggled when the actor has an active token in combat. Toggling deletes the actor's other stance effects; picking an inactive stance adds its effect and posts the stance item to chat; picking the active stance (with no other stance active) removes it.
- If the commands are missing, say the action has to be done from the Persistent HUD menu or the Actions sidebar.

## Pitfalls

- **Foundry v14 only**: minimum 14.361, verified on 14.370. It also supports sf2e.
- **Distance tooltip**: when `tooltip.distance` is not `never`, the module sets that client's pf2e `distanceDisplay` setting to `never`. This is why pf2e's own distance display disappears.
- **Token HUD is not opening**: check `persistent.selection`. If it is `select` and `persistent.display` is not `disabled`, the Token HUD is turned off. Also check `token.activation`.
- **Time bar is missing for players**: the pf2e world-clock setting that lets players view it is off. The module's `time.enabled` cannot override it.
- **Shortcuts are per user, per world actor**: another user, including the GM, sees different shortcuts on the same actor. The "Copy User Shortcuts" menu copies them between owners.
- **Changes the generic tools cannot make**: the sidebars, shortcut use, keybinds ("Set Persistent Actor", "Use Sidebar Filter", "Alternate Controls" for the tracker), pinning favourites and the avatar crop are all UI-only.
- **Reloads**: settings apply live, except `foundrySidebar.expand`, which is applied only when the client loads.
- **Use Resolve** (pf2e Stamina variant, characters only) opens a dialog on the user's client to pick Take a Breather (SP to max) or Steel Your Resolve (if the actor has that feat: + half max SP). Either spends 1 Resolve. Do it in the UI, or with `update-document` on the actor's `system.attributes.hp.sp.value` and `system.resources.resolve.value`.

Source: https://github.com/reonZ/pf2e-hud at tag 2.57.1 (commit c1c925a75315e5d58bd84676a793ee2889c65e68); helper library reonZ/foundry-helpers @ 5fee511.
