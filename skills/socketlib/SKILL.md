---
name: socketlib
description: socketlib (module id "socketlib") is a developer library with no UI, no settings and no flags; other modules use it to run functions on the GM's client or on other players' clients over Foundry sockets. Use when the GM asks what socketlib is or whether it can be disabled, when a module that depends on it fails for players ("no GM connected", "SocketlibNoGMConnectedError", "SocketlibRemoteException", "handler has not been registered", "socketlib | Failed to register socket"), or when troubleshooting player actions that need a GM online.
---

# socketlib

## What it does in play

- Nothing visible. It adds no buttons, sheets, settings, flags, chat cards or compendia.
- It is a dependency for other modules. Those modules use it so a player's client can ask
  a GM's client to do something the player lacks permission for (update a token they do
  not own, move an item between actors, etc.), or broadcast an effect to every client.
- In practice: a player-triggered action from a dependent module that needs GM rights
  only works while a GM is logged in (connected and active).

Tell the GM plainly: socketlib is needed only because other active modules require it.
Do not suggest disabling it while any dependent module is active. The assistant cannot see which
modules declare the dependency (list-modules returns no relationships); do not guess,
send the GM to Game Settings > Manage Modules, where each module lists its requirements.

## Data model

- No document flags. socketlib never reads or writes `flags.*` on any document.
- No world or client settings (the source registers none). `get-settings {"module":"socketlib"}`
  answers "No settings for socketlib". That is expected, not a fault.
- All state is in memory on each client, rebuilt at every page load:
  - global `socketlib` (on `window`), created in the `init` hook, then the hook
    `socketlib.ready` fires.
  - `socketlib.modules`: Map of module id -> socket; `socketlib.system`: the game
    system's socket, if the system registered one.
  - each socket listens on the Foundry socket channel `module.<module-id>` (or
    `system.<system-id>`) and keeps a Map of named handler functions.

## Settings that matter

None. There is nothing to read or change with get-settings / set-setting.

## Inspecting it with the tools

1. Confirm it is installed and active:
   `list-modules {"activeOnly": true}` -> look for the entry with id `socketlib` (installed: v1.1.4).
2. Check whether a GM is online (most socketlib failures come from this):
   `world-info {}` -> users online; at least one GM user must be connected to the world.
3. There is nothing else to inspect with the generic tools: no flags
   (`get-document-raw` with path `flags.socketlib` will be empty on every document) and no
   placeables carry a socketlib flag namespace.

## Changing it with the tools

Nothing to change. Do not call update-document, create-document or set-setting for
socketlib. Enabling/disabling the module is done only in Manage Modules (GM UI) and
requires a world reload.

## API reference (for explaining to the GM or a module author)

See [api.md](api.md) for every function, recipient rules, return behaviour and the error
classes. Summary:

- `socketlib.registerModule(id)` / `socketlib.registerSystem(id)` -> socket
- `socket.register(name, fn)`
- `socket.executeAsGM(handler, ...args)` -> awaits one GM's return value
- `socket.executeAsUser(handler, userId, ...args)` -> awaits that user's return value
- `socket.executeForAllGMs`, `executeForOtherGMs`, `executeForEveryone`,
  `executeForOthers`, `executeForUsers(handler, userIds[], ...args)` -> fire-and-forget

## Troubleshooting a dependent module (diagnose, then explain)

Match the error the GM or player reports (usually from the browser console, F12):

| Message / error name | Meaning | What to tell the GM |
|---|---|---|
| `SocketlibNoGMConnectedError` "...because no GM is connected" | a player action needed a GM client and none is active (`game.users.activeGM` is empty) | a GM must be logged in to the world; check with world-info |
| "...because all GMs disconnected while the execution was being dispatched" | the GM left mid-request | retry once a GM is back |
| `SocketlibInvalidUserError` "No user with id ... exists" / "is not connected" / "disconnected while ..." | the target user is offline or gone | that player must be logged in |
| `SocketlibRemoteException` "Please see <name>'s error console" | the handler threw on the executing client | the real error is in that user's (usually the GM's) F12 console; it is a bug or bad data in the dependent module, not socketlib |
| `SocketlibUnregisteredHandlerError` "No socket handler with the name 'X' has been registered" / "Function 'X' has not been registered as a socket handler" | the calling client itself has no such handler (the dependent module did not register it, or failed to register its socket) | look for a "Failed to register socket" line earlier in that client's console; otherwise it is a bug in the dependent module |
| `SocketlibUnregisteredHandlerError` "has been refused by <name>'s client, because this handler hasn't been registered" | the executing client does not have that module's handler: module versions differ between clients, a stale cached client, or the module failed to load there | have that user reload (F5); make sure both run the same module version |
| console "socketlib \| Someone tried to register module 'X', but no module with that name is active" | module X is not enabled | enable X or ignore |
| console "socketlib \| Someone tried to register system 'X', but that system isn't active" | code for a system other than the world's system tried to register | ignore unless a feature is missing |
| console "socketlib \| Failed to register socket for module 'X'. Please set "socket":true ..." | module X's manifest lacks `"socket": true`, or the world was not restarted after installing/updating it | return to setup and relaunch the world (a browser refresh is not enough); otherwise it is a bug in X |

## Module commands

None. socketlib's public API only registers sockets and executes other modules'
handlers; it offers nothing read-only to query. Never try to call another module's socketlib handlers on its behalf:
handlers are that module's internal API and can change the world without approval.

## Pitfalls

- `executeAsGM` from a player checks `game.users.activeGM`; only a GM connected to the
  world counts.
- With several GMs online, `executeAsGM` runs on exactly one of them (Foundry's
  designated `activeGM`). If that GM disconnects while another GM is still online, the
  pending request is not rejected by socketlib and the caller may hang until reload.
- If the caller is itself a GM, `executeAsGM` runs locally; GM-only testing therefore
  does not reveal player-side failures. Test with a player account.
- Fire-and-forget calls (`executeFor*`) never report remote errors back; failures show
  only in the receiving client's console.
- A system socket (`registerSystem`) is not cleaned up when a user disconnects (the
  disconnect handler only walks module sockets) — pending system requests to that user may
  hang. This matters only if the game system itself registers with socketlib.
- The manifest inside tag v1.1.4 still says `"version": "1.1.3"`; the installed listing
  shows v1.1.4. v1.1.3 -> v1.1.4 changed only `compatibility.verified` (13 -> 14),
  README and CHANGELOG; src/ is unchanged.
- v14: nothing to migrate; compatibility is `minimum 11`, `verified 14`.
- `executeForUsers` removes the caller's own id from the array it was given (in place).

Source: https://github.com/farling42/foundryvtt-socketlib at tag v1.1.4
(commit 310798e6e1230484f94c100e1d58e88895591938): module.json, README.md,
CHANGELOG.md, src/socketlib.js, src/errors.js.
