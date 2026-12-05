---
name: monks-combat-details
description: Monk's Combat Details (monks-combat-details) is a Foundry combat quality-of-life module. It adds turn and next-up notifications and sounds, round chat markers, placeholder combatants, a combat playlist, hidden enemies and hide-until-turn, auto-defeated at 0 HP, combat-only token bars, start-position shadows, remembered targets and a pf2e encounter XP budget on the tracker. Use when the GM mentions Monk's Combat Details, a placeholder combatant, lair or hazard turn markers, combat music, "your turn" popups, auto-defeated, hidden enemies in the tracker, combat bars or encounter difficulty.
---

# Monk's Combat Details (monks-combat-details)

Flag namespace and setting namespace: `monks-combat-details`. Public global: `game.MonksCombatDetails`
(the module class; there is no `game.modules.get(id).api`). This skill covers module version 14.03 on Foundry v14 with pf2e.

## What it does in play

Almost everything runs as hooks in each user's browser. Auto-defeated, round markers, the combat playlist, placeholder
removal and invisible-dead run only on a connected GM client; player notifications run on each player's client.
- **Turn notifications (players only):** a "Next up" note when the user's combatant is next and a "Your turn"
  note when it starts. Each can play a sound. They show as a toast, or as an HTML template if `nextup-file`/`turn-file` is set.
  The GM never sees the text notes, but can hear the sounds if the GM's `play-next-sound`/`play-turn-sound` is on (NPC turns).
- **Round markers:** the GM client posts chat messages "Round Start", "Round N" and "Round End" (when a started combat is deleted).
- **Encounter setup:** switches to the Combat tab when a combat is created and back to Chat at round 1. It pops out the tracker
  when the combat is created or started (`popout-when`) and closes it when the last combat is deleted. Before the start
  (`order-initiative`), a player sees their own unrolled combatants at the top; the GM sees unrolled non-player combatants at the top.
- **Strictness:** confirms before starting a combat with unrolled initiative (`prevent-initiative`). Toggling a token out of a
  started combat from the token (Token HUD) does nothing (`prevent-token-removal`).
- **Hiding:** `hide-enemies` hides non-player combatants from players until the combat starts. `hide-until-turn` keeps
  them hidden until their first turn. `hide-defeated` hides defeated rows. `invisible-dead` hides the token when it gets the `dead` status.
  `auto-reveal` un-hides the combatant when its token is un-hidden.
- **Auto-defeated:** when a GM client updates an actor's `system.attributes.hp.value`, the module sets the combatant's
  `defeated` to (HP == 0) in the `*-zero` modes or (HP < 0) in the `*-negative` modes. It also clears `defeated` when HP moves off that value. While a combat is running, it also keeps the actor's defeated status effect in sync with the combatant `defeated` toggle.
- **Turn automation (per client):** clears targets after your turn, re-targets last turn's targets
  (`remember-previous`), selects the combatant, pans to it, and opens the NPC's sheet on its turn (GM only, `show-combatant-sheet`).
- **Start-position shadow:** a sepia ghost marks where a token stood when it first moved during a started combat. It goes away
  when the token returns to that spot or the turn changes.
- **Placeholders:** extra combatants such as lair actions, hazards, spell durations or reminders. They can remove themselves
  after N rounds, but the GM must confirm in a dialog.
- **Combat playlist:** a Playlist that starts when the combat starts (round 1, turn 0). Sounds that were playing are paused and
  saved, then resumed when the combat is deleted.
- **Encounter rating (pf2e):** with `show-combat-cr` on, the sidebar tracker shows "XP Bud.: N" and Trivial, Low,
  Moderate, Severe or Extreme. It uses `game.pf2e.gm.calculateXP`. Party = tokens with disposition Friendly (1). Hazards are counted separately.
- **Combat bars:** a second "Combat Display Bars" mode per token, used only while the token is in combat (`add-combat-bars`).
- **Context menu on combatants:** "Set as Current Combatant", "Target", and "Create Placeholder" (copies that combatant;
  present only if `enable-placeholders` was not `"false"` at load).
- **MATT action:** registers the tile action "Add Combat Placeholder" (type id `monks-combat-details.placeholder`, group
  "Monk's Combat Details") if Monk's Active Tiles is active.

## Data model

| Document | Path | Type / values | Written by |
|---|---|---|---|
| Combatant | `flags.monks-combat-details.placeholder` | `true` marks a placeholder | placeholder UI, API, MATT action |
| Combatant | `flags.monks-combat-details.removeStart` | number: `combat.round` when the placeholder was created | same |
| Combatant | `flags.monks-combat-details.removeAfter` | number of rounds; absent = never | placeholder config "Remove After (rounds)" |
| Combatant | `flags.monks-combat-details.reveal` | `true` once the GM toggles the combatant's `hidden` field; exempts it from `hide-until-turn` | GM client on `updateCombatant` |
| Combat | `flags.monks-combat-details.lastPlaying` | array of PlaylistSound UUIDs paused at combat start | GM client |
| Token (and `prototypeToken` on Actor) | `flags.monks-combat-details.displayBarsCombat` | `-1` or absent = same as `displayBars`; else `CONST.TOKEN_DISPLAY_MODES`: `0` NONE, `10` CONTROL, `20` OWNER_HOVER, `30` HOVER, `40` OWNER, `50` ALWAYS | Token config field "Combat Display Bars" |
| Token | `flags.monks-combat-details.targets` | array of token ids: the GM's remembered targets for that combatant | GM client at next turn |
| User | `flags.monks-combat-details.targets` / `remember-previous` / `combat-position` | player's remembered targets (token ids) / bool mirror of the client setting / popout position object | the user's own client; `targets` also by the GM client when the GM advances past a player-owned combatant |
| ChatMessage | `flags.monks-combat-details.roundmarker` | `true` on round messages | GM client |

Placeholder removal rule: when a placeholder becomes the current combatant and
`removeAfter <= combat.round - removeStart`, the GM gets a "Remove Placeholder Combatant" confirm. Nothing is deleted unless the GM clicks Yes.

Hiding rule (non-GM view): core `hidden` always wins. Otherwise, a non-player-owned combatant is hidden while
`hide-enemies` is on and the combat has not started. With `hide-until-turn` on, it stays hidden after the start until
its turn has come once (round > 1 or turn index reached), unless its `reveal` flag is `true`.

## Settings that matter

Read the current values with `get-settings {"module":"monks-combat-details"}`. Do not assume the defaults. The full key list
with scopes, choices and reload needs is in [settings.md](settings.md). The main ones:
- `auto-defeated` (world): `none` | `npc-zero` | `npc-negative` | `all-zero` | `all-negative`. NPC means disposition is not Friendly.
- `enable-placeholders` (world, string): `"true"` (sidebar button) | `"popout"` | `"both"` | `"false"`.
- `placeholder-initiative` (world): roll formula for placeholders. It may be empty in pf2e worlds; then give placeholders an explicit `initiative`.
- `hide-enemies`, `hide-until-turn`, `hide-defeated` (Combat Tracker Settings checkbox), `hide-defeated-main`, `invisible-dead`, `auto-reveal` (world).
- `combat-playlist` (world, hidden): Playlist **id** (not UUID); `""` = none. `show-combat-playlist` adds a picker to the sidebar tracker.
- `reroll-initiative` (world): rerolls every non-placeholder combatant at the start of each round after round 1.
- `show-combat-cr`, `show-combat-cr-in-combat` (world): pf2e encounter XP budget on the sidebar tracker (GM only).
- `round-chatmessages`, `show-start`, `prevent-initiative`, `prevent-token-removal` (world).
- Turn notification settings (`shownextup`, `showcurrentup`, `*-message`, `*-file`, `play-*-sound`, `volume`) are **client** scope.
  Each player sets their own in Configure Settings.

## Inspect

- Which combat is active, its round and turn: `world-info`.
- Combatants and their flags: `get-document-raw {"uuid":"Combat.<combatId>","path":"combatants"}`. Narrow with
  `"path":"combatants.<n>.flags.monks-combat-details"`. One combatant: `get-document-raw {"uuid":"Combat.<cId>.Combatant.<id>"}`.
- Placeholders = combatants with `flags.monks-combat-details.placeholder: true`. Rounds left = `removeAfter - (round - removeStart)`.
- Paused music to resume: `get-document-raw {"uuid":"Combat.<id>","path":"flags.monks-combat-details.lastPlaying"}`.
- Tokens with combat-bar or target flags: `list-placeables {"type":"tokens","flag":"monks-combat-details"}`, then
  `get-document-raw {"uuid":"Scene.<sId>.Token.<tId>","path":"flags.monks-combat-details"}`.
- An actor's prototype bars: `get-document-raw {"uuid":"Actor.<id>","path":"prototypeToken.flags.monks-combat-details"}`.
- A playlist id for `combat-playlist`: `get-document {"uuid":"Playlist.<id>"}` (the id is the part after `Playlist.`).
- Encounter difficulty: use the `encounter-rating` module command if it is listed (`list-module-commands {"module":"monks-combat-details"}`).
  Otherwise read the levels with `get-actor` and say that the tracker shows the module's own figure.

## Change

All of these go through the approval dialog. Put the purpose in `reason`.

Add a placeholder (lair action, hazard tick, spell timer). The combat must exist. A started combat is the normal case.
```json
create-document {"documentName":"Combatant","parent":"Combat.<combatId>",
  "data":{"name":"Lair: Collapsing Ceiling","img":"icons/svg/mystery-man.svg","initiative":15,"hidden":false,
          "flags":{"monks-combat-details":{"placeholder":true,"removeStart":<current round>,"removeAfter":3}}},
  "reason":"Add placeholder for the collapsing ceiling, removed after 3 rounds"}
```
- Leave out `removeAfter` for a permanent marker. Set `removeStart` to the combat's current `round` (0 if not started).
- To act right after the current combatant: use its initiative minus 1. If the next combatant is within 1, use the
  midpoint rounded to 0.1. This is the module's own default.
- To tie it to a token/actor (the module's "Create Placeholder" copy), also set `"actorId"` and `"tokenId"`. The name
  is usually `"<name> [Placeholder]"`.

Edit or extend a placeholder: `update-document {"uuid":"Combat.<cId>.Combatant.<id>","changes":{"flags.monks-combat-details.removeAfter":5},"reason":"..."}`.
Remove it now: `delete-document {"uuid":"Combat.<cId>.Combatant.<id>","reason":"..."}`.

Reveal a combatant hidden by `hide-until-turn`: `update-document` with `{"flags.monks-combat-details.reveal": true}`.
This does not help before the start: `hide-enemies` hides non-player combatants until the combat starts regardless of `reveal`.
Core hiding is the Combatant's `hidden` field; set `{"hidden": false}` for that. Any change to `hidden` makes the GM client set `reveal: true`.

Combat-only bars on a token: `update-document {"uuid":"Scene.<sId>.Token.<tId>","changes":{"flags.monks-combat-details.displayBarsCombat":50},"reason":"..."}`.
For future tokens use `"prototypeToken.flags.monks-combat-details.displayBarsCombat"` on the Actor. `-1` = use the normal bars.
This has no effect unless `add-combat-bars` is `true`.

Clear remembered GM targets for a combatant token: `{"flags.monks-combat-details.-=targets": null}` on the Token.
User flags cannot be changed with the tools; update-document refuses User documents.

Settings: `set-setting {"module":"monks-combat-details","key":"auto-defeated","value":"npc-zero","reason":"..."}`.
- Combat music: `set-setting` key `combat-playlist`, value `"<playlistId>"`. Changing it mid-combat with the tool does **not**
  swap the music; only the Combat Tracker Settings dialog does that. It takes effect at the next combat start. If `show-combat-playlist` is on, the picker on the GM's sidebar tracker overwrites
  `combat-playlist` with its selection when the combat starts.
- `enable-placeholders` values are strings: `"true"`, not `true`.

## Module commands

Run `list-module-commands {"module":"monks-combat-details"}` first. Use only what is listed. Proposed: `encounter-rating`
(read-only, pf2e only, args `{combat?: "Combat.<id>"}`), which returns the XP budget and rating the module shows on the tracker
(`game.MonksCombatDetails.getCR`). Example: `run-module-command {"module":"monks-combat-details","command":"encounter-rating","args":{},"reason":"Rate the encounter"}`.

## Pitfalls

- **pf2e:** `prevent-combat-spells` works only on dnd5e. It is hidden in pf2e and does nothing; say so if asked.
  `show-combat-cr` defaults to off in pf2e. Encounter rating counts only Friendly tokens as the party; fix token disposition if the number looks wrong.
- **pf2e auto-defeated:** it fires only when a GM client makes the HP update (`preUpdateActor` runs on the client that makes the update).
  It uses `system.attributes.hp.value`, so temporary HP does not matter. `invisible-dead` acts only on actors with
  `actor.token` (unlinked tokens); linked actors' tokens are not hidden.
- **Reload needed:** `add-combat-bars`, `hide-enemies`, `invisible-dead`, `remember-previous`. Also `enable-placeholders` when you
  switch it on from `"false"`, and `prevent-token-removal` either way: these are patched at init. Tell the GM to reload (F5).
- `prevent-token-removal` blocks only the token-side toggle (`TokenDocument.deleteCombatants`, used by the Token HUD), and only in a
  started combat. Removing from the tracker or `delete-document` on the Combatant still works.
- `get-settings` may show `prevent-token-removal` as `[redacted]`: the tool redacts keys that contain "token". Ask the GM, or
  look at Configure Settings > Monk's Combat Details.
- Client-scope settings returned by `get-settings` are the bridge GM browser's values, not each player's. `set-setting` on
  a client key changes only that browser.
- `hide-defeated` hides defeated rows with CSS on the popout and for players; `hide-defeated-main` extends it to the GM's sidebar.
  The module's hint says it requires core "Skip Defeated", but the code does not check that.
- `reroll-initiative` uses the pf2e initiative roll (Perception by default) every round and resets the turn to 0. Warn the GM before turning it on.
- Placeholder auto-removal, "Not all initiative rolled", and "Set as Current Combatant" are GM confirm dialogs. The
  assistant cannot click them. Tell the GM a dialog is waiting.
- Turn messages are Handlebars text; the context has `combatant` and `player` (e.g. `{{combatant.name}}`, `{{player.name}}`).
  A template file in `nextup-file`/`turn-file` gets the same context plus `{{message}}`. Built-in large-print templates:
  `modules/monks-combat-details/templates/large_print_next_turn.hbs` and `.../large_print_your_turn.hbs`.
- Only the module's own UI can do these: the tracker playlist picker, the context-menu Target option, the start-position shadows, and the popout position.
- **MATT "Add Combat Placeholder" action** (`"action": "monks-combat-details.placeholder"`) data keys: `entity` (token selector:
  token/within/players/previous), `name`, `image`, `hidden` (bool), `initiative`, `remove` (rounds). `name`, `initiative` and `remove`
  go through MATT's value/handlebars resolution. It creates one placeholder per selected token and does nothing unless the viewed
  combat is started. Read an existing tile (`get-document-raw` path `flags.monks-active-tiles.actions`) before writing one, and use
  the monks-active-tiles skill for the rest.

Source: https://github.com/ironmonk108/monks-combat-details, tag 14.03 (commit 311c490626d1fda5d63a367922f89a01e7ac7099).
