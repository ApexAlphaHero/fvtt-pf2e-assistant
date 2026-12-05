---
name: monks-bloodsplats
description: Monk's Bloodsplats (monks-bloodsplats) replaces defeated/dead non-PC tokens with a random blood splat, scorch mark, blob, bones or corpse image, fades the token (GM sees it faintly, players by default not at all), and hides its bars, overlay, effects and tooltip. Use when the GM asks about bloodsplats, splats, dead token appearance, why a dead monster did or did not splat, changing a token's splat image/colour/size, Edit Types / Edit Image Folders, the "Disable Bloodsplat Tokens" button, or blood colours per creature trait (undead, fiend, ooze...).
---

# Monk's Bloodsplats (monks-bloodsplats)

## What it does in play

- A token is "defeated" when its combatant is marked defeated **or** its actor's `statuses` contain the status id in the `defeated-status` setting (default `"dead"`; read the live value). Only actors that are **not** type `character` get a splat; NPCs, hazards, familiars, etc. do.
- When a non-`character` token is defeated, each client draws a splat sprite (tint = colour, alpha 0.7, size = token size x size factor) in a container on the Regions layer, centred on the token. If the canvas is already loaded it fades in over 800 ms.
- Token mesh alpha: the GM always sees it at `bloodsplat-opacity` (default 0.2). Players see it at 0 when `show-bloodsplat` is `"true"`. They see it at `bloodsplat-opacity` when it is `"both"` and the token is not hidden.
- While defeated, the token's resource bars, defeated (skull) overlay, status effect icons and hover tooltip are hidden.
- If Sequencer is active and `remove-effects` is true, Sequencer effects attached to the token are ended when the token or its combatant updates while defeated.
- No splat is drawn for actors with Item Piles enabled (`flags.item-piles.data.enabled`) or with sheet class `dnd5e.LootSheetNPC5e`/`core.MerchantSheet`.
- Removing the defeated state fades the splat out and restores the token.
- Splat type `none` draws no image, but the token still fades. With `show-bloodsplat: "true"`, players then see nothing at all.
- Splat type `unconscious` draws no image and skips the module's own fade and click-disable code. Bars, overlay, effect icons and tooltip are still hidden, and the `_refreshMesh` wrapper (below) still sets the token alpha, so do not promise the token "looks normal".
- The `_refreshMesh` wrapper checks `this.object?.type` instead of the actor type. That is always undefined, so a **defeated `character` token is faded too** (GM sees it at `bloodsplat-opacity`, players at 0 with `"true"`), even though it gets no splat image.
- Everything is client-side canvas rendering. Nothing is created in the scene (no Tiles, no Drawings). The only stored data is token flags and world settings.

## Data model

### Token flags: `flags.monks-bloodsplats` on the scene **TokenDocument** (not the Actor)

| key | type | meaning |
|---|---|---|
| `bloodsplat-type` | string | id from the `image-lists` setting (`blood`, `scorch`, `blob`, `bones`, `corpse`, `none`, `unconscious`, or a custom id). Absent = trait lookup, then `blood-types.default.type`. Empty string `""` (what Token Config saves for "-- Default --") = trait lookup, then the `blood` list; `default.type` is skipped. An unknown id, or a list with `count: 0`, also falls back to `blood`. Prefer deleting the key over writing `""`. |
| `bloodsplat-colour` | string `#rrggbb` | tint override. Note the spelling: `colour`, not `color`. |
| `bloodsplat-size` | number (e.g. 0.5–2) | size multiplier override. The Token Config UI has no field for it. Only data edits set it. |
| `bloodsplat-index` | integer >= 0 | which image of the list to use. The module sets it randomly when the token is added to combat, when combat starts, or when it first splats. If it is >= the list's `count`, the module rolls a new one. |

An update whose data contains `flags.monks-bloodsplats` (setting or `-=`-deleting a key inside it) makes the module destroy and redraw that token's splat, so changes show immediately. Deleting the whole namespace (`flags.-=monks-bloodsplats`) does **not** match, so the old splat stays until the scene is redrawn.

Resolution order (`getBloodType`, then `getBloodImage`). Step 2 for each field is the first pf2e trait in `actor.system.traits.value` (array order) whose `blood-types` entry has that field.
- type: token flag -> trait -> `blood-types.default.type` -> `"blood"`.
- colour: token flag -> trait -> the image list's `color` -> `blood-types.default.color` -> `#ff0000`. Because every built-in list has a `color`, changing `default.color` has no visible effect for them. Use a trait entry or the token flag instead.
- size: token flag -> trait -> `blood-types.default.size` -> the image list's `size` -> the `bloodsplat-size` setting -> 1.

### Settings (world unless noted)

Always read current values with `get-settings {"module":"monks-bloodsplats"}`. Do not assume them.

| key | type / values | what it does | reload |
|---|---|---|---|
| `show-bloodsplat` | `"true"` (hide token from players) or `"both"` (players also see faded token) | player visibility of the dead token | yes |
| `bloodsplat-opacity` | number 0–1, step 0.1, default 0.2 | alpha of the dead token itself (not the splat) | yes |
| `bloodsplat-size` | number 0.2–2, default 1 | global splat size relative to token | yes |
| `disabled-bloodsplats` | bool, default true | adds the "Disable Bloodsplat Tokens" toggle (splotch icon) to the Token controls | yes |
| `defeated-tokens-disabled` | bool, **client** scope | state of that toggle, per browser. When on (and combat is active and started), defeated tokens can't be clicked, selected or targeted. Leave it to the GM's button. | - |
| `remove-effects` | bool, default true | end Sequencer effects on defeated tokens | no |
| `defeated-status` | string status id, default `CONFIG.specialStatusEffects.DEFEATED` (`"dead"`) | which actor status counts as defeated, in addition to combatant `defeated`. Compared with `actor.statuses.has(...)`, so it must be a status **id**, not an effect name. | no |
| `blood-types` | object `{ <trait>: {type?, color?, size?}, default: {type, color} }` | per-trait splat image/colour (Edit Types menu) | yes (in-memory copy loaded at init) |
| `image-lists` | array of `{id, name, color?, count, opacity?, size?, folder?, ext?}` | the available image sets (Edit Image Folders menu). `count` bounds the random index. `folder` defaults to `/modules/monks-bloodsplats/images/<id>`, `ext` to `webp`. | yes (in-memory copy loaded at init) |
| `file-paths` | object `{ <folder>: [file paths] }` | cache of scanned image files. It is large, so don't dump it. | - |
| `remove-overlay`, `bloodsplat-colour`, `transfer-settings` | registered but not read by any code in 14.01 | changing them has no effect | - |

Built-in image lists and counts: blood 221 (#ff0000), scorch 16 (#000000), blob 10 (#00ff00), bones 17 (#ffffff, size 0.8), corpse 11 (#ffffff), plus `none` and `unconscious`. The `opacity` field of a list is saved but not used for drawing.

`blood-types` keys in pf2e are pf2e creature traits (from `CONFIG.PF2E.monsterTraits`), e.g. `undead`, `fiend`, `elemental`, `ooze`, `construct`, `plant`. The pf2e default is just `{default: {type: "blood", color: "#ff0000"}}`. The undead/fiend/ooze presets exist only for dnd5e.

## Inspect

- Is it on, and which version: `list-modules {"activeOnly": true}`. Look for `monks-bloodsplats`.
- Settings: `get-settings {"module": "monks-bloodsplats"}`.
- Tokens that carry splat flags on the current scene: `list-placeables {"type": "tokens", "flag": "monks-bloodsplats"}`. Add `"scene"` for another scene.
- One token's flags: `get-document-raw {"uuid": "Scene.<sid>.Token.<tid>", "path": "flags.monks-bloodsplats"}`.
- Why a token is or isn't splatted, step by step:
  1. Get the actor type with `get-document {"uuid": "<token uuid>"}` or `get-actor`. `character` never gets a splat image.
  2. Check that the token's combatant is `defeated` (`world-info` combat, or `get-document {"uuid":"Combat.<cid>.Combatant.<id>"}`), or that the actor has the `defeated-status` status. `get-document-raw {"uuid":"Actor.<id>","path":"effects"}` shows ActiveEffects with `statuses`. For an unlinked token, check the token's own `delta` (`get-document-raw {"uuid":"Scene.<sid>.Token.<tid>","path":"delta"}`).
  3. Work out the resolved type (see Resolution order). If it is `none`/`unconscious`, no image is drawn.
  4. Check the actor for `flags.item-piles.data.enabled` or `flags.core.sheetClass` (`get-document-raw` with those paths).
  5. If the type and state are right but no image shows on a custom list, the folder has no entries in `file-paths` (see Pitfalls).
- Selected tokens: use `get-selection`, then the steps above.

## Change

All token/actor edits are `update-document` (GM approval). Always give a reason.

- Set a token's splat image and colour:
  `update-document {"uuid":"Scene.<sid>.Token.<tid>","changes":{"flags.monks-bloodsplats.bloodsplat-type":"bones","flags.monks-bloodsplats.bloodsplat-colour":"#ffffff"},"reason":"Skeleton should leave bones"}`
- Size override: `{"flags.monks-bloodsplats.bloodsplat-size": 1.5}`.
- Re-roll or pick a specific image: set `flags.monks-bloodsplats.bloodsplat-index` to an integer in `[0, count-1]` of that list, or delete it with `{"flags.monks-bloodsplats.-=bloodsplat-index": null}`. A new index is rolled the next time it is needed.
- Clear all per-token overrides, deleting each key inside the namespace so the redraw fires: `{"flags.monks-bloodsplats.-=bloodsplat-type": null, "flags.monks-bloodsplats.-=bloodsplat-colour": null, "flags.monks-bloodsplats.-=bloodsplat-size": null, "flags.monks-bloodsplats.-=bloodsplat-index": null}`.
- Apply to every future token of an actor (core prototype token): `update-document {"uuid":"Actor.<id>","changes":{"prototypeToken.flags.monks-bloodsplats.bloodsplat-type":"scorch"},"reason":"..."}`. Tokens already placed keep their own flags.
- Splat a creature (make it defeated):
  - In combat: `update-document {"uuid":"Combat.<cid>.Combatant.<id>","changes":{"defeated":true},"reason":"Mark goblin defeated"}`. Set `false` to revert. This sets only the combatant field; it does not add a status to the actor.
  - Out of combat: the actor's `statuses` must contain the `defeated-status` id. The simplest route is to ask the GM to toggle the token HUD's Dead status (or the combat tracker's defeated toggle). Not from this module's code, and untested in pf2e: a core ActiveEffect whose `statuses` holds that id should also work: `create-document {"documentName":"ActiveEffect","parent":"Actor.<id>","data":{"name":"Dead","img":"icons/svg/skull.svg","statuses":["dead"]},"reason":"..."}` (use the live `defeated-status` value). It works for a linked actor; for an unlinked token, prefer the HUD route. To undo, delete that effect. `set-condition` does not apply: "dead" is not a pf2e condition.
- World settings: `set-setting {"module":"monks-bloodsplats","key":"show-bloodsplat","value":"both","reason":"Let players see dead tokens faintly"}`. Settings marked reload above take effect only after every client reloads. Tell the GM that.
- Per-trait mapping: read `blood-types`, merge your change, and write the **whole object** back, keeping `default`:
  `set-setting {"module":"monks-bloodsplats","key":"blood-types","value":{"default":{"type":"blood","color":"#ff0000"},"undead":{"color":"#4a4a4a"},"elemental":{"type":"scorch"},"ooze":{"type":"blob","color":"#0cb300"}},"reason":"..."}`. The example adds three trait entries; keep whatever entries the GM already has. Then every client must reload. The Edit Types menu (Configure Settings > Monk's Bloodsplats > Edit Types) edits only `type` and `color` per trait; it updates the running session of the client that saves it (other clients still need a reload), and saving it **drops any `size`** you wrote into a trait entry.
- Image lists / custom folders: use the module's **Edit Image Folders** menu (Configure Settings > Monk's Bloodsplats). Picking a folder or ext counts the files; saving writes `image-lists` and rescans files in memory on that client only. Don't hand-write `image-lists` through set-setting: `count` must match the real file count, and `file-paths` won't be rescanned.
- Saving Edit Image Folders writes only `id, name, color, count, opacity, folder, ext`. It **drops `size`**, so the built-in `bones` list loses its 0.8 size. If the GM wants it back, use a `blood-types` trait `size` or the token flag `bloodsplat-size`.

## Pitfalls

- PCs (`character`) get no splat image, and there is no setting to change that. Their token still fades when defeated (see What it does).
- pf2e `unconscious`/`dying` conditions do not trigger splats. Only combatant `defeated` or the `defeated-status` status (default `dead`) does. If the GM wants splats at 0 HP, the creature must be marked dead/defeated, either by hand or by pf2e's own automation if they use it.
- Trait order matters: the first trait in `system.traits.value` with a `blood-types` entry wins, field by field.
- `bloodsplat-index` is per token. Copy-pasted tokens keep the same image.
- Custom folder images can vanish after reload. Every client reads `file-paths` at init and rescans only when it is empty; the Edit Image Folders save rescans in memory only and never saves `file-paths`. If a folder has no entry in `file-paths`, no splat is drawn for that list. Setting `file-paths` to `{}` makes every client rescan at its next load, but the GM client saves the result only if the scan finished before `ready`, and a player without file-browse permission may get an empty scan. Do not do this on your own; explain it to the GM and let them decide.
- When combat starts, the GM client assigns `bloodsplat-index` to combatants in order, but it stops at the first combatant whose type is `none`/`unconscious` (the loop uses `return`). Later combatants get their index when they first splat instead.
- The splats are sprites in the Regions layer. They are not documents, so they can't be listed, moved or deleted. To hide a splat, change the token flags, clear the defeated state, or delete the token.
- `game.MonksBloodsplats.refreshAllBloodsplats()` exists but only redraws the local canvas. The assistant cannot call it. Flag updates already trigger a redraw.
- Token Config gets "Bloodsplat Colour" and "Bloodsplat Image" fields (GM only). There is no size or index field there.
- v14 (module requires core 14): the Edit Types / Edit Image Folders menus are ApplicationV2. The "Disable Bloodsplat Tokens" toggle (setting name "Disable Control") lives in Token controls only when `disabled-bloodsplats` is true. The 14.01 changelog says it became opt-in, but the code default of `disabled-bloodsplats` is still `true`; the toggle state itself (`defeated-tokens-disabled`) defaults to off.

Source: https://github.com/ironmonk108/monks-bloodsplats, tag 14.01 (commit 0e7c68375487da5dfbf8d5a57344d38faa6585bf).
