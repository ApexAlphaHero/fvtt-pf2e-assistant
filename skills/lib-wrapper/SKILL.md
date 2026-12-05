---
name: lib-wrapper
description: libWrapper (module id "lib-wrapper") is a developer library other Foundry modules use to wrap core Foundry methods. It has no gameplay features; it detects conflicts between modules, reports which package caused an error, and lets the GM prioritise or deprioritise packages. Use when the GM mentions libWrapper or lib-wrapper, a "libWrapper:" warning or error notification, "Conflict detected between X and Y", "modify the same FoundryVTT functionality", module priorities, High-Performance Mode, or asks which module is breaking something.
---

# libWrapper (lib-wrapper)

## What it does in play

- It is a library (`"library": true` in its manifest). It adds nothing to scenes, actors, tiles or chat. Other modules call `libWrapper.register(...)` to patch Foundry methods through it.
- It orders every wrapper on a method by type (LISTENER, then WRAPPER, then MIXED, then OVERRIDE) and, within a type, by package priority.
- It detects conflicts and shows them as UI notifications:
  - Potential conflict (warning): "{A} and {B} modify the same FoundryVTT functionality and are more likely to conflict."
  - Confirmed conflict (error, permanent notification): "Conflict detected between {A} and {B}."
  - Errors thrown inside wrapped code: the notification reads "libWrapper: {title}: Error detected in {type}." (sometimes followed by "It is likely this {type} has not been updated for FVTT {version}."). The JS console version reads "Error detected in {type} {title}." and adds "This is *not* a libWrapper bug." It names the package that caused it.
  - A package that patches a method libWrapper already wraps, without using libWrapper, triggers the potential-conflict warning above; the JS console adds "Detected non-libWrapper wrapping of '<method>' by <package>."
  - A WRAPPER-type wrapper that does not call the next wrapper is unregistered automatically, and an error naming that package is reported.
- Each distinct message is shown only once per page load. Notifications raised before the `ready` hook are held until `ready`.
- Most libWrapper errors are caused by the module it names, not by libWrapper. Tell the GM to report the problem to that module, not to libWrapper.

## Data model

- It stores **no document flags** at all. Do not look for `flags.lib-wrapper` on tiles, tokens, actors or scenes.
- All state lives in world/client settings (below), plus in-memory data (the list of active wrappers, conflict counts) that disappears on reload and is visible only in the module's settings menu.

## Settings

Read current values with `get-settings {"module":"lib-wrapper"}`. Do not assume the defaults.

| key | scope | type | default | meaning |
|---|---|---|---|---|
| `notify-issues-gm` | world | Boolean | true | Show conflict/error notifications to GMs. |
| `notify-issues-player` | world | Boolean | false | Show them to players too. |
| `high-performance-mode` | world | Boolean | false | Wrappers left on the AUTO performance mode use FAST (static) dispatch, which disables most dynamic conflict detection. The hint says to turn it off when installing or updating packages. |
| `log-verbosity` | client | Number | 400 | Console verbosity. Choices: 0 All, 200 Debug, 300 Information, 400 Warning. Client scope: it applies only to the browser it is set in. |
| `module-priorities` | world | Object | `{}` | Hidden (config:false). Package priority lists, normally edited in the settings menu. Format in [priorities.md](priorities.md). |

The menu "libWrapper Settings Menu" (Game Settings > Configure Settings > libWrapper, GM only) has four tabs:
- **Priorities**: three lists (Prioritized, Unprioritized, Deprioritized), with up/down/move buttons, Save and Reset.
- **Conflicts**: conflicts detected this session, with a "Show ignored conflicts" checkbox.
- **Active Wrappers**: every wrapped method and the packages wrapping it, with their types.
- **About**.

Conflicts and Active Wrappers exist only in memory. They are visible only in this menu, and only to users who can modify settings. **You cannot read them with any tool.** For those, send the GM to the menu.

## Inspecting

- Check that the module is active, and its version: `list-modules {"activeOnly": true}`. Look for id `lib-wrapper`, version 1.13.5.1.
- Read the settings: `get-settings {"module":"lib-wrapper"}`. The `module-priorities` value shows which packages the GM has prioritised or deprioritised.
- To answer "which modules use libWrapper", read the menu's Active Wrappers tab. There is no tool for it. `list-modules` shows installed modules, but not whether each one uses libWrapper. Do not guess.
- To diagnose a notification, ask the GM for the exact text, or for the JS console (F12) lines starting with `libWrapper`. The message names the packages involved.

## Changing things

All of these need approval and a clear reason.

- Turn notifications off for GMs (for example, a known harmless warning):
  `set-setting {"module":"lib-wrapper","key":"notify-issues-gm","value":false,"reason":"Silence libWrapper conflict popups for GMs"}`
- Show issues to players: `set-setting {"module":"lib-wrapper","key":"notify-issues-player","value":true,"reason":"..."}`
- High-Performance Mode: `set-setting {"module":"lib-wrapper","key":"high-performance-mode","value":true,"reason":"..."}`. Warn that this reduces conflict detection. The setting has no change handler: each wrapper reads it only when its wrapper list changes (register/unregister, normally at startup), so ask the GM to reload all clients.
- `log-verbosity` is client-scoped. set-setting changes it only for the client the assistant's connection runs as, not for the GM's own browser. Have the GM change it in their own Configure Settings.
- Package priorities: prefer the menu's Priorities tab. To write the setting directly, follow [priorities.md](priorities.md) exactly. Always read the current value first and merge your change into it; do not overwrite it blindly. **A reload is required**, because priority is captured when each wrapper is registered at startup.
- Reset priorities: `set-setting {"module":"lib-wrapper","key":"module-priorities","value":{},"reason":"Reset libWrapper priorities"}`, then reload.

Nothing here uses update-document or create-document.

## Troubleshooting workflow (GM asks "module X is broken / libWrapper error")

1. Ask for, or read back, the notification text. Identify the named package(s).
2. A confirmed conflict between A and B: suggest giving the more important one priority (Priorities tab, or [priorities.md](priorities.md)), then reloading. If both use OVERRIDE, only the higher-priority one survives. The other loses its override (hook `libWrapper.OverrideLost`).
3. "{X}: Error detected in module": the fault is in X. Suggest updating X, checking its compatibility with the running Foundry and pf2e versions (`world-info`, `list-modules`), or disabling X to confirm.
4. If high-performance-mode is true, suggest turning it off temporarily so libWrapper can detect more conflicts, then reload.
5. Do not suggest disabling libWrapper itself as a fix. Modules that need it stop working without it, and libWrapper is not the cause of the errors it reports.

## Module commands

None. The public API (`libWrapper.register`, `unregister`, `unregister_all`, `ignore_conflicts`, `version`, `versions`, `version_at_least`, `is_fallback`) is for package developers, who patch code at load time. The data a GM would want (active wrappers, conflicts) is not part of the documented API. Never register, unregister or ignore wrappers on a GM's behalf.

## Pitfalls

- v14: 1.13.5.0 declares compatibility with Foundry v14 (verified "14"); its only code change was avoiding a `Game` deprecation warning. 1.13.5.1 has no code changes. The settings menu is still an ApplicationV1 FormApplication, but it sets `_warnedAppV1 = true` to suppress the AppV1 deprecation warning.
- libWrapper cannot register wrappers before the `init` hook. Load-order issues show up as errors at startup.
- Packages that patch Foundry methods without libWrapper appear as type "MANUAL" in Active Wrappers. They are always ranked below every libWrapper-registered package, including deprioritised ones.
- Notifications are deduplicated per page load. Once dismissed, the same message will not reappear until a reload.
- Priority changes, and anything touching high-performance-mode, need a page reload. The menu's Save button offers one itself.

Source: https://github.com/ruipin/fvtt-lib-wrapper at tag v1.13.5.1 (commit c0521af), with submodule fvtt-shared-library at 4ceb153.
