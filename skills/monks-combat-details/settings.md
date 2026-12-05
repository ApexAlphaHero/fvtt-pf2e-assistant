# monks-combat-details settings (v14.03)

Read current values with `get-settings {"module":"monks-combat-details"}`. Change them with `set-setting` (approval needed).
"Reload" means the setting is read once at load or declares `requiresReload`, so tell the GM to reload after changing it.
Client-scope values are per browser: changing one with the tool affects only the GM bridge browser.

## Combat preparation
| Key | Scope | Type / choices | Default | Effect |
|---|---|---|---|---|
| `prevent-initiative` | world | bool | true | Confirm dialog when starting a combat with unrolled initiative |
| `prevent-token-removal` | world | bool | true | Token-side toggle (Token HUD) cannot remove a token from a started combat. Reload |
| `order-initiative` | client | bool | true | Before the start, unrolled owned (player) or unrolled NPC (GM) combatants sort to the top |
| `prevent-combat-spells` | world | `prevent`/`both`/`true`/`false` | true | dnd5e only; ignored in pf2e |
| `enable-placeholders` | world | `"true"` sidebar / `"popout"` / `"both"` / `"false"` | `"true"` | "Add Placeholder Combatant" button and the "Create Placeholder" context entry. Reload when enabling |
| `placeholder-initiative` | world | roll formula string | system formula (may be empty in pf2e) | Formula used when placeholders roll initiative |
| `placeholder-image` | world | image path | `icons/svg/mystery-man.svg` | Default placeholder image |
| `show-combat-playlist` | world | bool | false | Playlist dropdown on the GM's sidebar tracker before the start |
| `show-combat-cr` | world | bool | false in pf2e | Encounter XP budget and rating on the GM's sidebar tracker before the start |
| `show-combat-cr-in-combat` | world | bool | false | Keep that rating visible after the start (also in Combat Tracker Settings) |
| `combat-alert` | world | bool | true | Notification pip on the Combat tab for everyone when a combat is created |

## Combat details
| Key | Scope | Type | Default | Effect |
|---|---|---|---|---|
| `clear-targets` | client | bool | true (runtime default: GM true, players false) | Clear your targets when your token's turn ends |
| `remember-previous` | client | bool | true | Re-target last turn's targets when your turn comes. Reload |
| `round-chatmessages` | world | bool | true | Round Start / Round N / Round End chat markers |
| `reroll-initiative` | world | bool | false | Reroll all non-placeholder initiative at each new round (also in Combat Tracker Settings) |
| `show-start` | world | bool | true | Ghost image at a token's start position during a started combat |
| `pan-to-combatant` | client | bool | false | Pan to your combatant at turn start |
| `select-combatant` | client | bool | true | Control your combatant's token at turn start |
| `show-combatant-sheet` | world | bool | false | GM: open the non-player combatant's sheet on its turn |

## Combat tracker automation
| Key | Scope | Type / choices | Default | Effect |
|---|---|---|---|---|
| `switch-combat-tab` | world | bool | true | GM switches to the Combat tab when a combat is created |
| `switch-chat-tab` | world | bool | true | Switch back to Chat once round 1 starts |
| `popout-combat` | client | bool | true | Player opt-in to the popout (when `opencombat` allows players) |
| `popout-when` | world | `created`/`starts` | `starts` | When the tracker pops out |
| `opencombat` | world | `none`/`everyone`/`gmonly`/`playersonly` | `everyone` | Who gets the popout |
| `combat-position` | client | `""` manual / `topleft`/`topright`/`bottomleft`/`bottomright` | `bottomright` | Popout placement; manual uses the saved user flag |
| `close-combat-when-done` | world | bool | true | Close the popout when no combats remain |
| `hide-enemies` | world | bool | false | Hide NPC combatants from players until the start. Reload |
| `hide-until-turn` | world | bool | false | Hide NPC combatants from players until their first turn |
| `invisible-dead` | world | bool | false | Hide the token when a `dead` status effect is added (unlinked actors only). Reload |
| `auto-defeated` | world | `none`/`npc-zero`/`npc-negative`/`all-zero`/`all-negative` | `npc-zero` | Mark defeated at 0 / below 0 HP |
| `hide-defeated-main` | world | bool | false | Apply hide-defeated to the GM sidebar too |
| `auto-reveal` | world | bool | true | Un-hide the combatant when its token is un-hidden |
| `auto-scroll` | world | bool | true | Scroll the tracker to the current combatant |

## Combat status bars
| Key | Scope | Type | Default | Effect |
|---|---|---|---|---|
| `add-combat-bars` | world | bool | false | Enables the per-token `displayBarsCombat` flag. Reload |
| `combat-bar-opacity` | world | number 0-1, step 0.05 | 0.3 | Bar opacity in combat when not controlled or hovered |

## Combat turn notification
| Key | Scope | Type | Default | Effect |
|---|---|---|---|---|
| `shownextup` / `showcurrentup` | client | bool | true | Players' "next up" / "your turn" notes |
| `nextup-message` / `turn-message` | client | Handlebars string | localized text with `{{combatant.name}}` | Note text; context has `combatant`, `player` |
| `nextup-file` / `turn-file` | client | template path | `""` | HTML template instead of a toast; it gets `{{message}}` |
| `play-next-sound` / `play-turn-sound` | client | bool | runtime default: players true, GM false | Play the sound |
| `play-round-sound` | client | bool | true | Play the new-round sound |
| `next-sound` / `turn-sound` / `round-sound` | world | audio path, `*` wildcard allowed | `modules/monks-combat-details/sounds/{next,turn,round}.ogg` | Sound file(s) |
| `volume` | client | 0-100 step 10 | 60 | Scaled by the core ambient volume. The code checks id `monks-sound-enhancement` (no s) for the sound-effects volume, so with Monk's Sound Enhancements installed it still uses ambient |
| `large-print` | client, hidden | bool | false | Legacy. If true at load, it is converted to the large-print templates and reset |

## Hidden world settings (set through the Combat Tracker Settings dialog)
| Key | Type | Effect |
|---|---|---|
| `hide-defeated` | bool | Hide defeated combatant rows (popout, players; GM sidebar if `hide-defeated-main`). Hint says it needs core Skip Defeated; code does not check |
| `combat-playlist` | Playlist id string | Playlist played from combat start to combat delete |
