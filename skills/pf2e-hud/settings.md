# PF2e HUD settings (module "pf2e-hud", v2.57.1)

- Keys are the exact strings to pass to `get-settings` and `set-setting`.
- "Hidden" means the setting does not appear in Configure Settings. Its value is changed by HUD buttons.
- The tool can change user-scope settings only for the GM's own client.

| Key | Scope | Type / choices (default) | Effect |
|---|---|---|---|
| `healthStatusData` | world, hidden | object (`{}`) | Health status labels; shape in SKILL.md. Edited through the menu "Config Health Status" |
| `tracker.started` | world | bool (false) | Players see the HUD tracker only once combat has started. Before that, players see it only if they own a combatant; after it, only if they can observe a combatant |
| `tracker.partyAsObserved` | world | bool (false) | Actors in the Party alliance count as observed: players see exact HP in the tracker |
| `tracker.enabled` | user | bool (true) | Turn the HUD combat tracker on or off for this client |
| `tracker.textureScaling` | user | bool (true) | Scale tracker portraits by the token texture scale |
| `tracker.collapsed` | user, hidden | bool (false) | Whether the tracker is collapsed |
| `dice.enabled` | user | bool (true) | Dice panel above the chat |
| `time.enabled` | user | bool (true) | World-time bar. For players it also needs pf2e world clock "players can view" |
| `time.short` | user, hidden | bool (false) | Compact time display |
| `token.activation` | user | disabled / first / second (first) | Which click on a token opens the Token HUD |
| `token.mode` | user | exploded / left / right (exploded) | Token HUD layout |
| `tooltip.distance` | user | never / idiot (feet) / smart (meters) / weird (squares) (idiot) | Distance shown in the hover tooltip. Any value other than never sets the client's pf2e `distanceDisplay` to never |
| `tooltip.status` | user | bool (true) | Show the health status label in the tooltip (also needs `healthStatusData.enabled`) |
| `tooltip.delay` | user | number 0-2000 step 50 (250) | Delay in ms before the tooltip appears |
| `tooltip.draw` | user | number 0-20 (4) | Thickness of the line drawn to the distance target; 0 = no line |
| `persistent.display` | user | disabled / left / middle (left) | Position of the Persistent HUD |
| `persistent.selection` | user | manual / select / combat (manual) | How the Persistent HUD actor is chosen. `select` turns the Token HUD off |
| `persistent.slots` | user | number 0-20 step 2 (0) | Extra shortcut slots beyond 18 |
| `persistent.autoFill` | user | bool (true) | Auto-fill NPC shortcuts until the user changes them by hand |
| `persistent.tokenAvatar` | user | bool (false) | NPCs with no avatar use the prototype token image |
| `persistent.shiftEffect` | user | bool (true) | Shift must be held to click effect icons in the HUD |
| `persistent.savedActor` | user, hidden | Actor UUID string ("") | Actor set by hand in the Persistent HUD |
| `persistent.cleanPortrait` | user, hidden | bool (false) | Show the portrait UI only on hover |
| `persistent.journal` | user, hidden | JournalEntry UUID ("") | Journal set with "Select Journal Entry" |
| `persistent.lockOwned` | user, hidden | bool (false) | Prevent selecting owned actors from the Persistent HUD list |
| `persistent.showEffects` | user, hidden | bool (true) | Show the effects row |
| `persistent.favorites` | user, hidden | Actor UUID[] ([]) | Pinned actors |
| `foundrySidebar.expand` | user | bool (true) | Expand the Foundry sidebar on load (takes effect on the next load) |
| `foundrySidebar.noRollMode` | user | bool (false) | Hide the roll-mode buttons in chat |
| `foundrySidebar.noFormat` | user | bool (false) | Hide the chat format panel |
| `useModifiers` | user | bool (false) | Show modifiers in place of DCs in the HUDs |
| `highestSpeed` | user | bool (false) | Show the highest speed when none is picked by hand |
| `alwaysFilter` | user | bool (false) | Sidebar filter box always visible |
| `hideUntrained` | user, hidden | bool (false) | Hide untrained skills in the Skills sidebar |

Keybindings (registered by the module; ids are `pf2e-hud.<id>`):
- `persistent-setActor` "Set Persistent Actor"
- `sidebar-filter` "Use Sidebar Filter"
- `tracker-alternate` "Alternate Controls" (default Left Ctrl)

Change them in Configure Controls.
