---
name: tagger
description: Tagger (tagger) is a Foundry VTT library module that puts free-text tags on placeables (tokens, tiles, walls, lights, sounds, templates, drawings, notes, regions) and actor prototype tokens, stored in flags.tagger.tags, with a global Tagger API to find them, tag rules ({#} numbering, {id}), tag pills and a tag: search in the v14 Placeables sidebar. Use when a GM mentions Tagger, tags or tagging objects, "tag:" search, finding all objects with a tag, numbered tags like guard_{#}, or Monk's Active Tiles targets that use Tagger tags.
---

# Tagger (tagger) v1.6.0, Foundry v14

Tagger has **no world or client settings** (confirmed: `get-settings {"module":"tagger"}`
returns "No settings for tagger"). It has one keybinding, no chat output and no
`game.modules.get("tagger").api`; its API is the global `window.Tagger` (browser only,
you cannot call it directly). Everything lives in one flag: `flags.tagger.tags`.

## What it does in play

- Adds a **"Tagger (press enter to complete)"** fieldset to the config sheets of Token,
  Tile, Drawing, Region, AmbientLight, AmbientSound, Wall, MeasuredTemplate and Note.
  The GM types tags, comma separated, presses Enter or **Add tags**; pills can be
  clicked to edit, x to remove, dragged to reorder or dragged into another open config
  sheet to move the tag. The check-mark button ("Apply tag rules") applies the rules below.
  On Token config the field sits in the Identity tab, on Tile Appearance, Drawing
  Position, Region Identity/Appearance; on the others just above the submit button.
  The README says prototype tokens get the field too, but the source only hooks the
  classes listed above (no `PrototypeTokenConfig`); if the GM does not see it there,
  set `prototypeToken.flags.tagger.tags` with `update-document` (see Change).
- Tags are only labels. Other things act on them: macros calling `Tagger.getByTag(...)`,
  and Monk's Active Tile Triggers (MATT), which can target "Tagger" entities in its
  actions. Tagger itself never moves, hides or triggers anything.
- **Tag rules** run when a tagged document is **created** (token placed, tile pasted,
  Token Attacher prefab spawned, MATT tile created; creating an Actor applies them to
  the actor's own `flags.tagger.tags`, not to its prototype token tags):
  - `{#}` becomes the lowest free positive number among objects **in the scene the
    creating client is viewing** whose tag matches the same pattern. `guard_{#}` gives
    `guard_1`, then `guard_2`; a gap (guard_2 deleted) is refilled.
  - `{id}` becomes a random 16-char Foundry ID. Within one creation (e.g. a Token
    Attacher prefab and its attached objects) the same tag at the same position in the
    tag list gets the same ID, so linked objects share it.
  - Holding **Left Ctrl** while dropping/creating skips the rules (keybinding
    `tagger.do-not-apply-tag-rules`, rebindable in Configure Controls).
  - Rules are NOT applied on update. Writing `"guard_{#}"` into an existing token
    stores the literal text until someone clicks the check-mark button in its config
    and then saves the config (the button only changes the unsaved form).
- **v14 Placeables sidebar** (scene sidebar tab listing tokens, tiles, lights...): each
  entry shows its tags as pills, and the search box accepts `tag:` terms. Details and
  colour meanings: [sidebar-search.md](sidebar-search.md).

## Data model

| Document | Path | Type |
| --- | --- | --- |
| TokenDocument, Tile, Wall, AmbientLight, AmbientSound, MeasuredTemplate, Drawing, Note, Region (embedded in a Scene) | `flags.tagger.tags` | array of strings |
| Actor (prototype token; copied to each new token, then rules run) | `prototypeToken.flags.tagger.tags` | array of strings |
| Actor itself (rarely used; not searched by getByTag) | `flags.tagger.tags` | array of strings |
| Any of the above, transient | `flags.tagger.data.preprocessed` | boolean, internal Token Attacher bookkeeping; never set it |

- Tags are trimmed, empty ones dropped. A comma is always a separator, so a tag can
  never contain a comma. Spaces inside a tag are allowed (`"boss fight"`).
- Tags are **case-sensitive** as stored. Duplicates are removed by the UI and API, but
  not by the update hook, so never write the same tag twice.
- No flag (or key deleted) means "no tags". Clearing tags through the UI or API
  deletes the key (`flags.tagger.-=tags`), it does not store `[]`.
- Only Scene placeables are searched by the API. Items, journal entries, scenes,
  actors and playlists can carry the flag but nothing in Tagger looks at them.
- Tagger's preUpdate hook (runs on the client making the update) also accepts a
  comma-separated string and converts it to an array (trimmed, empties dropped), and
  turns an empty value into a `-=tags` deletion. Always send a proper array anyway.
  On an Actor update the hook only looks at `prototypeToken.flags.tagger.tags`, not at
  the actor's own `flags.tagger.tags`.

### API matching semantics (what macros and MATT see)

`Tagger.getByTag("enemy")` matches only a tag that is exactly `enemy`
(case-sensitive, whole tag). `*` is a wildcard (`enemy*`, `*boss*`). With several tags
the object must have **all** of them unless `matchAny: true`; `matchExactly: true`
means the object has those tags and no others. Other options: `caseInsensitive`,
`allScenes`, `sceneId` (defaults to the scene on the GM's canvas), `objects`, `ignore`,
`returnObjects`. Tag strings are turned into regexes **without escaping**, so `.`,
`(`, `+`, `?`, `[` in a tag behave as regex syntax in API searches; advise tag names of
letters, digits, `_`, `-` and spaces. Full API list: [api.md](api.md).

## Settings

None. Do not call `set-setting` for tagger. The only configurable thing is the
"Don't apply tag rules on drop" keybinding (default Left Ctrl), which is changed in
Configure Controls, not through any tool.

## Inspect

1. Is it active: `list-modules {"activeOnly": true}` and look for `tagger`.
2. Which placeables on a scene have tags:
   `list-placeables {"type": "tokens", "flag": "tagger"}`; repeat for `tiles`, `walls`,
   `lights`, `sounds`, `regions`, `drawings`, `notes`, `templates`. Add
   `"scene": "<scene uuid or name>"` for a scene other than the viewed one.
3. Read the tags of one object:
   `get-document-raw {"uuid": "Scene.abc.Token.def", "path": "flags.tagger"}`
   returns e.g. `{"tags": ["enemy", "guard_2"]}`.
4. Tags a token will get when placed from an actor:
   `get-document-raw {"uuid": "Actor.xyz", "path": "prototypeToken.flags.tagger"}`.
5. Find everything with tag X: list the scene's placeables with `"flag": "tagger"` for
   each type, then read `flags.tagger` on each and match yourself, using the API
   semantics above (exact and case-sensitive unless the GM asks for loose matching).
   If the `find-by-tag` module command exists (`list-module-commands {"module": "tagger"}`),
   prefer it: it uses Tagger's own matcher and can search all scenes.
6. Selected tokens: `get-selection`, then step 3 on each UUID.

## Change

All writes go through `update-document` / `create-document` and show the GM an
approval dialog; give a clear `reason`. There is no "add one tag" operation in the
generic tools, so always **read the current array, edit it, write the whole array**.

Set (replace) tags on a placeable:
```json
update-document {"uuid": "Scene.abc.Tile.ghi",
  "changes": {"flags.tagger.tags": ["trap", "pit_1"]},
  "reason": "Tag the pit tile so the MATT trap can target it"}
```

Add a tag: read with `get-document-raw ... "path": "flags.tagger"`, append if not
present, write the full array as above. Remove a tag: same, filtered.

Clear all tags:
```json
update-document {"uuid": "Scene.abc.Token.def",
  "changes": {"flags.tagger.-=tags": null},
  "reason": "Remove all Tagger tags from the goblin token"}
```
(Writing `[]` also leaves the object with no tags: Tagger's hook adds the `-=tags`
deletion to the update.)

Tags for every future token of an actor (rules run per placement, so `{#}` numbers them):
```json
update-document {"uuid": "Actor.xyz",
  "changes": {"prototypeToken.flags.tagger.tags": ["hellknight", "guard_{#}"]},
  "reason": "New Hellknight tokens get numbered guard tags"}
```
This does not change tokens already on scenes; update those individually.

Create a tagged placeable (rules apply on create, against the scene on the GM's canvas):
```json
create-document {"documentName": "Tile", "parent": "Scene.abc",
  "data": {"texture": {"src": "path/to/image.webp"}, "x": 1000, "y": 800,
           "width": 200, "height": 200,
           "flags": {"tagger": {"tags": ["door_{#}"]}}},
  "reason": "Add a tagged door tile"}
```

Bulk changes (e.g. "tag all 6 wolves `pack`"): one `update-document` per object; tell
the GM how many approvals to expect first.

## Module commands

Check `list-module-commands {"module": "tagger"}`. If present:
- `find-by-tag {tags, matchAny?, matchExactly?, caseInsensitive?, allScenes?, scene?, limit?}`
  (read-only): runs `Tagger.getByTag` and returns `count`, `truncated` and up to `limit`
  (default 100) results with UUID, type, scene, name and tags. Matching is the API's
  (whole tag, case-sensitive, `*` wildcard), except that the command treats regex
  characters such as `.` `(` `+` `?` literally, where a macro would read them as regex.
- `apply-tag-rules {uuids}` (changes, approval): runs `Tagger.applyTagRules`, which
  turns `{#}`/`{id}` in existing tags into real values. The objects must be on the scene
  the GM is currently viewing and must have a tag containing `{#}` or `{id}`. Objects
  given in one call that carry the same `{id}` tag at the same position get the same
  ID. Without this command, compute the next free number yourself (lowest positive
  integer not used by a matching tag on that scene) and write the result with
  `update-document`.

## Pitfalls

- Tag rules only run on **create** (or the config's check-mark button / applyTagRules).
  A literal `{#}` written by update stays literal and will not match searches for `guard_1`.
- `{#}` counts objects in the scene shown on the **creating client's canvas**
  (`game.canvas.id`), not the parent scene of the new document. If the GM is viewing a
  different scene when you create a document on scene B, numbering can collide. Check
  `world-info` (current scene) before relying on `{#}`, or write explicit numbers.
- A GM holding Left Ctrl while you create something skips rules (rare, but explains
  literal `{#}`).
- Several documents created in one batch are numbered before any of them exists, so
  they can all get the same `{#}` number. Create numbered objects one at a time.
- Sidebar search is lenient (case-insensitive, substring); the API is strict. An amber
  pill means "the sidebar shows it but `getByTag(term)` would not". If a MATT action or
  macro "doesn't find" an object the sidebar shows, compare case and full spelling.
- MATT integration: when a tile is created, Tagger applies `{#}`/`{id}` rules to MATT
  action data whose `location`/`entity` id starts with `tagger:` or whose name starts
  with `[Tagger] ` (see [api.md](api.md)). Editing those actions is a MATT task; use the
  `monks-active-tiles` skill.
- Token Attacher prefabs get their attached objects' rules applied on creation. The
  README warns both integrations "may not fully work in v14".
- Unlinked tokens: tags are on the TokenDocument, not on the actor. Changing an actor's
  prototype never retags existing tokens.
- Tag edits through the tools update sidebar pills live; no reload is needed.
- pf2e: Tagger has nothing system-specific. Tags are not pf2e traits or roll options.
- The tag editor field, drag-reordering pills and the Placeables sidebar search are UI
  only; you reproduce their effect through the flag.

Source: https://github.com/fantasycalendar/FoundryVTT-Tagger, tag 1.6.0
(commit b15870d91a8f8e2c65ad419856120785412a292e): src/tagger.js, src/tagger-handler.js,
src/config-ui.js, src/sidebar-tab.js, src/hotkeys.js, src/constants.js, README.md, changelog.md.
