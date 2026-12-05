# Monk's Little Details settings (v14.01)

Namespace `monks-little-details`. "Reload" = `requiresReload` or read only at startup.
Defaults marked (pf2e) are what this system gets. Always read live values with
`get-settings {"module": "monks-little-details"}`.

| Key | Scope | Type / choices | Default | Reload | Effect |
|---|---|---|---|---|---|
| `alter-hud` | world | Boolean | true | yes | Labels and sorts Token HUD status effects |
| `clear-all` | world | Boolean | true | no | "Clear All" statuses button (never shown on pf2e) |
| `sort-by-columns` | client, hidden | Boolean | false | yes (read at ready) | Legacy; if true, makes `sort-statuses` default to columns |
| `sort-statuses` | client | `none` / `rows` / `columns` | `rows` | no | Order/layout of HUD statuses |
| `alter-hud-colour` | world | Boolean | false (pf2e) | no | Highlight active statuses in the HUD |
| `add-extra-statuses` | world | Boolean | false (pf2e; true on dnd5e) | yes | Add `additional-effects` to the status list |
| `additional-effects` | world, hidden | Array of `{id, name, img}` | `[]` (pf2e) | yes (read at ready; Edit Effects submit also applies it in that browser) | The extra statuses; edited via menu "Edit Effects" |
| `change-invisible-image` | world | Boolean | true | yes | Replace the hidden-token control icon |
| `core-css-changes` | world | Boolean | true | yes | Core CSS tweaks (file picker thumbnails contain, etc.) |
| `window-css-changes` | world | Boolean | true (false if pf2e-dorako-ui active) | no | Solid window backgrounds |
| `chat-css-changes` | world | Boolean | true | no | Solid chat sidebar background |
| `directory-padding` | world | Number 1-10 | 4 | no | Sidebar directory indent in px |
| `compendium-additional` | world | Boolean | true | yes | Compendium type filtering; sets core compendium sort mode to `"t"` if unset |
| `compendium-shortcuts` | world | Boolean | true | yes | Compendium type filter buttons (needs `compendium-additional` on) |
| `compendium-view-artwork` | world | Boolean | true | no | Image button on scene compendium entries |
| `add-quicklinks` | world | Boolean | true | no | File picker quick links |
| `remove-favorites` | world | Boolean | false | no | Hide core file picker favourites |
| `scene-palette` | world | Boolean | true | no | Dominant-colour palette in Scene/User config |
| `find-my-token` | client | Boolean | registered true; overwritten at ready to GM false / player true | no | Find my Token button |
| `show-notify` | client | Boolean | true | yes | Keep chat notify pip until chat tab opened |
| `highlight-notify` | client | Boolean | true | no | Highlight tab instead of pip (only while `show-notify` is on) |
| `lighting-progress` | world | Boolean | true | no | GM progress bar during darkness transitions |
| `pause-border` | world | Boolean | true | no | Border around screen while paused |
| `pause-border-colour` | world | String `#RRGGBB` | `#4DD0E1` | no | Pause border colour |
| `open-actor` | world | Boolean | true | no | Actor sidebar popout opens own/last actor sheet |
| `reposition-collapse` | world | Boolean | true | yes | Sidebar collapse button position |
| `module-management-changes` | world | Boolean | true | no | Dependency colouring in Manage Modules |
| `key-swap-tool` | world | Boolean | false | yes | Register hold-key layer swap keybindings |
| `dual-monitor` | client | `none` / `left` / `right` | `none` | no | Centre new windows on one half of the screen |

Settings menus (UI only, GM): `update-images` (Update Images dialog),
`editEffects` (Edit Effects dialog for `additional-effects`).

Keybindings (Configure Controls, not settings): `movement-key` (M, GM only),
`release-targets` (Alt+T), and when `key-swap-tool` is on `swap-<tool>-control` /
`change-<tool>-control` for tokens, templates, tiles, drawings, walls, lighting,
sounds, regions, notes.
