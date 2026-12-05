# Sequencer stored effect data (flags.sequencer.effects.<key>[i][1])

Built in `src/sections/effect.js` `_sanitizeEffectData()` at tag 4.3.2. Each stored
entry is `[effectId, effectData]`; `effectData._id === effectId`. Read-only reference:
do not hand-edit entries.

| field | type | meaning |
|---|---|---|
| `_id` | string | effect id (16 chars) |
| `flagVersion` | string | data version, currently "3.2.1"; older ones are migrated on load |
| `sequenceId` | string | id of the Sequence that created it |
| `creationTimestamp` | number | ms epoch |
| `sceneId` | string | scene id |
| `creatorUserId` | string | User id; that user (or a GM) can end it |
| `moduleName` | string | module that played it ("Sequencer" when from a macro/the Player) |
| `users` | string[] or false | user ids that see it; false = everyone |
| `name` | string | `.name()`; used by `getEffects/endEffects({name})`, wildcards `*` allowed there |
| `origin` | string | `.origin()`, usually an item/effect UUID |
| `private` | bool | hidden from the Sequencer Manager |
| `temporary` | bool | never stored (should not appear here) |
| `tiedDocuments` | string[] | UUIDs; deleting any ends the effect |
| `local`, `remote` | bool | how the sequence was played |
| `source` | string or {x,y} | placeable UUID or canvas point |
| `target` | string, {x,y} or null | stretch/rotate/move target |
| `attachTo` | object or false | `{active, align, edge, bindVisibility, bindAlpha, bindScale, bindRotation, bindElevation, ...}` |
| `stretchTo` | object or false | `{attachTo, onlyX, requiresLineOfSight, hideLineOfSight}` |
| `rotateTowards`, `moveTowards`, `moves`, `moveSpeed` | | motion of the sprite |
| `missed` | bool | lands near, not on, the target |
| `copySprite` | object or false | `{uuid, ...options}` copies a token/tile image |
| `file` | string | database path (`jb2a.x.y`) or file path |
| `customRange`, `forcedIndex`, `fileOptions` | | file selection details |
| `text` | object or false | text effect |
| `shapes` | array | drawn shapes |
| `masks` | array | objects used as masks (UUID strings, or canvas data when no UUID) |
| `scale`, `spriteScale`, `size`, `angle`, `anchor`, `spriteAnchor`, `offset`, `spriteOffset`, `randomOffset`, `randomRotation`, `scaleToObject`, `zeroSpriteRotation`, `template` | | transforms |
| `elevation`, `sortLayer`, `zIndex`, `levels`, `aboveLighting`, `aboveInterface`, `xray`, `constrainedByWalls`, `isometric` | | layering |
| `opacity` | number | 0-1 |
| `tint` | number | decimal colour |
| `blendMode`, `filters`, `flipX`, `flipY`, `spriteRotation`, `randomSpriteRotation`, `loopOptions` (`{loops, loopDelay, endOnLastLoop}`) | | appearance |
| `duration`, `playbackRate`, `extraEndDuration`, `time` | | timing |
| `persist` | bool | true for every stored entry |
| `persistOptions` | object | `{persistTokenPrototype?: bool, id?}` |
| `fadeIn`, `fadeOut`, `scaleIn`, `scaleOut`, `rotateIn`, `rotateOut`, `fadeInAudio`, `fadeOutAudio`, `animations`, `volume` | | animation/audio |
| `screenSpace*` | | screen-space (UI overlay) placement |
| `nameOffsetMap` | object | offsets of named locations used by the sequence |
| `syncGroup` | string | effects in the same group play in sync |

Sounds (`flags.sequencer.sounds`) and motions (`flags.sequencer.motions`) use the same
`[id, data]` pair shape with their own fields; inspect them with get-document-raw
rather than assuming field names.
