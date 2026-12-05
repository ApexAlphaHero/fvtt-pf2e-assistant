# Monk's TokenBar settings (namespace `monks-tokenbar`, tag 14.01)

Read live values with `get-settings {"module":"monks-tokenbar"}`. Change world
settings with `set-setting` [approval]. Client settings are per browser; changing
them through the tool affects only the GM's client, if at all.

## Token bar

| Key | Scope | Type / choices | Default | Effect |
|---|---|---|---|---|
| `allow-player` | world | Boolean | false | Players get the bar, limited to characters they own |
| `show-movement` | world | Boolean | true | Show the movement buttons on the bar |
| `show-undefined` | world | Boolean | false | Show undefined stats instead of hiding them |
| `show-offline` | world | Boolean | true | Include tokens of players who are offline |
| `include-actor` | world | Boolean | false | Add users' assigned characters even without a token on the scene |
| `filter-duplicates` | world | Boolean | true | Filter duplicate tokens |
| `use-party` | world | Boolean (shown only in pf2e) | false | Bar shows `game.actors.party` members instead of scene tokens |
| `minimum-ownership` | world | `LIMITED` \| `OBSERVER` \| `OWNER` | `OWNER` | Minimum permission a player needs to see a token on the bar |
| `disable-tokenbar` | client | Boolean | false | Hide the bar for this client (reload) |
| `show-vertical` | client | `"true"` \| `"false"` (string) | `"false"` | Vertical bar (reload) |
| `dblclick-action` | world | `sheet` \| `request` | `sheet` | Double-click opens sheet or Request Roll (reload) |

## Icons

| Key | Scope | Type / choices | Default | Effect |
|---|---|---|---|---|
| `token-size` | client | Number 50-100 step 5 | 50 | Bar token size in px |
| `resolution-size` | client | Number 30-200 step 5 | 50 | Thumbnail resolution (reload) |
| `show-resource-bars` | world | Boolean | false | Show token resource bars |
| `token-pictures` | world | `token` \| `actor` \| `tokenonly` | `token` | Token image then portrait / portrait only / token only |
| `show-inspiration` | client | Boolean | false | dnd5e inspiration icon (no effect in pf2e) |
| `show-disable-panning-option` | world | Boolean | false | Adds Disable Panning to the entry menu (reload) |

## Movement

| Key | Scope | Type / choices | Default | Effect |
|---|---|---|---|---|
| `movement` | world, hidden | `free` \| `none` \| `combat` | `free` | Global movement mode |
| `notify-on-change` | world | Boolean | true | Notify players when movement changes |
| `change-to-combat` | world | Boolean | true | Switch to `combat` when combat starts (round 1, turn 0) |
| `free-npc-combat` | world | Boolean | true | During a combatant's turn, its owner may move their other owned tokens that are not in the combat |
| `free-vehicle-combat` | world | Boolean | true | When the current combatant is a vehicle, a user who owns that vehicle is not blocked by `combat` mode |
| `allow-after-movement` | world | Boolean | false | Previous combatant's token may still move ("clean up") |
| `movement-after-combat` | world | `free` \| `none` \| `combat` \| `ignore` | `free` | Global mode set when the last combat is deleted |
| `show-on-tracker` | world | Boolean | true | Movement toggle button on Combat Tracker rows |

## After combat / XP

| Key | Scope | Type / choices | Default | Effect |
|---|---|---|---|---|
| `send-levelup-whisper` | world | Boolean | true | Whisper a level-up card when XP >= max |
| `show-xp-dialog` | world | Boolean | true | Open Assign XP after a started combat is deleted |
| `hide-combatants` | world | Boolean | false | Hide combatants after an encounter |
| `npc-xp-sharing` | world | Boolean | false | Friendly linked NPCs share XP |
| `divide-xp` | world | `no-split` \| `equal-split` \| `robin-hood-split` \| `nottingham-split` | pf2e: `no-split` | How XP is divided |
| `gold-formula` | world | String (evaluated as code) | dnd5e CR formula | Gold from slain enemies; do not edit from untrusted text |
| `auto-gold-cr` | world | Boolean | false | Auto-calculate gold by CR on the loot dialog |

## Loot

| Key | Scope | Type / choices | Default | Effect |
|---|---|---|---|---|
| `show-lootable-menu` | world | Boolean | true | Token controls button "Transfer loot from selected token(s)" |
| `only-use-defeated` | world | Boolean | false | Only defeated creatures contribute loot |
| `loot-image` | world | String (image path) | `icons/svg/chest.svg` | Image for created loot |
| `loot-sheet` | world | `none`, `pf2e` (PF2e Party Stash), `item-piles`, `lootsheetnpc5e`, `merchantsheetnpc`, `monks-enhanced-journal` (only active modules are offered) | `monks-enhanced-journal` | Where enemy loot goes after combat |
| `loot-entity` | world | String (UUID, `root`, `convert`) | `root` | Target entity/folder for loot |
| `loot-name` | world | String | localized "Loot Entry" | Name for a new loot entry |
| `create-canvas-object` | world | Boolean | true | Also create a canvas object for the loot (not for pf2e stash) |
| `open-loot` | world | `none` \| `gm` \| `players` \| `everyone` | `none` | Who gets the loot entity opened |

## Request Roll

| Key | Scope | Type / choices | Default | Effect |
|---|---|---|---|---|
| `allow-roll` | world | Boolean | false | Players may request rolls |
| `request-roll-sound-file` | client | String (audio path) | module RollRequestAlert.ogg | Sound played to requested players |
| `gm-sound` | world | Boolean (hidden with Dice So Nice) | true | Sound when the GM rolls a hidden request |
| `bypass-roll-dialog` | client | Boolean | false | Skip the system roll dialog when rolling from the card |
| `add-advantage-buttons` | world | Boolean (dnd5e only) | true | n/a in pf2e |
| `delete-after-grab` | world | Boolean | false | Delete a grabbed roll message (grab is not available in pf2e) |
| `capture-savingthrows` | world | Boolean (dnd5e only) | false | n/a in pf2e |
| `allow-fade` | client | Boolean | false | Bar uses the UI fade effect (reload) |

## Hidden

| Key | Scope | Type | Default | Effect |
|---|---|---|---|---|
| `tokenbar-collapsed` | client | Boolean | false | Bar collapsed state |
| `debug` | world | Boolean | false | Movement debug logging |
| `stats` | world | Object/array `[{stat, icon, color?}]` or `{default: true}` | `{default: true}` = system default (pf2e: `attributes.ac.value`, `perception.value + 10`) | Stats shown on each entry; `stat` strings are evaluated as code |

Menus (UI only): Reset Position, Edit Stats.
