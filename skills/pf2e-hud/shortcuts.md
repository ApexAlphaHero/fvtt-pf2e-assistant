# PF2e HUD shortcut entries (read-only reference)

Path: `flags.pf2e-hud.shortcuts.<userId>.<set>` on the world actor.
- `<set>` is "1", "2" or "3" (the shortcut-set slider).
- The value is an array. The array index is the slot number, and `null` marks an empty slot.
- The bar has 18 slots plus the user's `persistent.slots` (0 to 20, even numbers only).

Use this file to **explain or audit** existing entries. Do not write entries by hand. They are checked against the actor's live items, and an invalid entry shows as broken. Ask the user to drag the item onto the bar in the Persistent HUD.

Every entry has these fields:

| Field | Type |
|---|---|
| `type` | one of the types in the table below |
| `name` | string |
| `img` | image path |
| `custom` | `{img?: path or null, name?: string or null}`: user overrides set through the shortcut's edit popup |

Extra fields depend on `type`:

| type | Extra fields |
|---|---|
| `action` | `itemId` |
| `feat` | `itemId` |
| `stance` | `itemId`, `effectUUID` (Item UUID of the stance effect) |
| `consumable`, `equipment` | `itemId`, `slug` |
| `strike` | `itemId`, `slug`, `attachment` (bool) |
| `blast` | `itemId`, `elementTrait` (a key of CONFIG.PF2E.effectTraits) |
| `spell` | `itemId`, `slug`, `entryId` (spellcasting entry id), `category` (charges, flexible, focus, innate, prepared, ritual, scroll, spontaneous, server, staff, virtual, wand), `castRank` (1-10), `groupId` (0-10), `slotId` (>=0), `isAnimist` (bool) |
| `toggle`, `blastCost` | `domain`, `option` (a pf2e roll-option toggle) |
| `skillAction` | `key` (skill action key), `statistic`, `variant?`, `sourceId` (Item UUID), `override: {agile?, dc?, statistic?}` |
| `extraAction` | `key` (extras action key, e.g. Aid), `statistic?`, `sourceId`, `override: {agile?, dc?, statistic?}` |
| `macro` | `macroUUID` |

For NPCs, set "1" is generated automatically (not saved) while the user's set "1" is empty and their `persistent.autoFill` is true. Auto-Fill in the shortcut menu saves the generated set "1" and replaces the user's whole `shortcuts.<userId>` object, so sets "2" and "3" are deleted.
