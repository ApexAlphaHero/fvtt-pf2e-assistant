# socketlib API reference (v1.1.4, from src/socketlib.js)

Global: `socketlib` (also `window.socketlib`), created in the Foundry `init` hook. Then
`Hooks.callAll("socketlib.ready")` fires; dependent modules register inside that hook.
It is NOT exposed as `game.modules.get("socketlib").api`.
`socketlib.errors` holds the error classes below.

## Registration

| Call | Behaviour |
|---|---|
| `socketlib.registerModule(moduleId)` | Returns the existing socket if already registered. Returns `undefined` and logs an error if the module is not active or its manifest lacks `"socket": true`. Socket channel: `module.<moduleId>`. |
| `socketlib.registerSystem(systemId)` | Returns `undefined` if `systemId` is not the active system. Logs an error (but still creates the socket) if the system manifest lacks `"socket": true`. Channel: `system.<systemId>`. |
| `socket.register(name, func)` | Stores a named handler. Non-function: error, ignored. Duplicate name: warning, ignored (first wins). Must be registered on BOTH the calling and the executing client. |

Handlers run with `this.socketdata.userId` = id of the user who triggered the call.

`handler` in every execute call is either the registered name or the same function
object that was registered; unknown handler -> the returned promise rejects with
`SocketlibUnregisteredHandlerError` before anything is sent. All execute calls are `async`,
so every error below arrives as a rejected promise, not a synchronous throw.

## Execution

| Call | Who runs it | Runs locally? | Returns |
|---|---|---|---|
| `executeAsGM(handler, ...args)` | exactly one GM: `game.users.activeGM` | yes if caller is a GM (then no socket traffic) | Promise of the handler's return value; rejects on remote error |
| `executeAsUser(handler, userId, ...args)` | that user | yes if `userId` is the caller | Promise of return value; rejects with `SocketlibInvalidUserError` if user unknown or not active |
| `executeForAllGMs(handler, ...args)` | every connected GM | yes if caller is GM | nothing; does not wait |
| `executeForOtherGMs(handler, ...args)` | every connected GM except caller (a non-GM caller: all GMs) | no | nothing; does not wait |
| `executeForEveryone(handler, ...args)` | all connected clients | yes | nothing; does not wait |
| `executeForOthers(handler, ...args)` | all other clients | no | nothing; does not wait |
| `executeForUsers(handler, userIds[], ...args)` | listed users | yes if caller id is in the list (it is removed from the passed array in place) | nothing; non-array -> rejects with `TypeError` |

Synchronous exceptions from the local run in `executeForAllGMs`, `executeForEveryone` and
`executeForUsers` are caught and logged, not thrown. Remote failures of fire-and-forget calls
are never reported back to the caller.

## Error classes (`socketlib.errors`)

All extend `SocketlibError` (extends `Error`).

| Class | Raised when |
|---|---|
| `SocketlibNoGMConnectedError` | `executeAsGM` with no active GM, or all GMs disconnect while a request is pending |
| `SocketlibInvalidUserError` | `executeAsUser` to an unknown/offline user, or the target disconnects while pending |
| `SocketlibRemoteException` | the handler threw on the remote client (details only in that client's console) |
| `SocketlibUnregisteredHandlerError` | handler not registered locally, or the remote client refused because it lacks the handler |
| `SocketlibInternalError` | unknown response type (should not happen) |

## Wire format (for reading socket traffic)

Channel `module.<id>` (or `system.<id>`). Type codes: 0 COMMAND, 1 REQUEST,
2 RESPONSE (defined, never sent), 3 RESULT, 4 EXCEPTION, 5 UNREGISTERED.
- COMMAND / REQUEST: `{handlerName, args, recipient, type, id}` (`id` only on REQUEST);
  recipient 0 ONE_GM, 1 ALL_GMS, 2 EVERYONE, or an array of user ids.
- RESULT: `{id, result, type}`. EXCEPTION / UNREGISTERED: `{id, type, userId}`.
A response is accepted only from a GM (ONE_GM request) or from a user in the recipient
array; otherwise it is dropped with a console warning.
