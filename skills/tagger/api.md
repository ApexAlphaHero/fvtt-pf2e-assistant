# Tagger API reference (v1.6.0)

The API is the global `Tagger` class (`window.Tagger`, set in the `init` hook). There is
no `game.modules.get("tagger").api`. You cannot call it: only a macro, another module
or a reviewed module command can. Use this page to explain what a GM's macro or a MATT
action does, and to copy the same matching rules when you search by hand.

"Objects" can be PlaceableObjects or Documents. Tagger always works on the Document
(`obj.document ?? obj`). Tags are given as an array, or as one string split on commas.
Tags are trimmed and empty ones are dropped.

## Read functions

| Function | Returns | Notes |
| --- | --- | --- |
| `Tagger.getByTag(tags, options?)` | array of Documents (`{sceneId: [docs]}` with `allScenes`) | Searches tokens, lights, sounds, templates, tiles, walls, drawings, notes and regions of one scene |
| `Tagger.hasTags(objects, tags, options?)` | boolean | true if at least one of the given objects matches |
| `Tagger.getTags(object)` | array of strings | `flags.tagger.tags`, or `[]` |

### Options for getByTag and hasTags

| Option | Type | Default | Meaning |
| --- | --- | --- | --- |
| `matchAny` | boolean | false | Object needs at least one of the tags (default: all of them) |
| `matchExactly` | boolean | false | Object has all the tags and no other tags. Cannot be combined with `matchAny` (throws) |
| `caseInsensitive` | boolean | false | Lowercases the search tags and the object tags (RegExp tags are not lowercased) |
| `allScenes` | boolean | false | Search every scene; result is an object keyed by scene id, scenes with no hit left out |
| `sceneId` | string | `game.canvas.id` (scene on that client's canvas) | Scene to search; throws if not found |
| `objects` | array | all placeables of the scene | Test only these |
| `ignore` | array | none | Leave these out |
| `returnObjects` | boolean | false | Return canvas PlaceableObjects instead of Documents where they exist |

### Matching

Each string tag becomes the regex `^<tag>$`, with each `*` replaced by `(.*?)`. The tag
is **not escaped**, so `.`, `+`, `?`, `(`, `[`, `|` in a tag act as regex syntax. RegExp
objects can be passed and are used as given. So by default:

- `getByTag("enemy")` matches only the tag `enemy` (not `Enemy`, not `enemyBoss`).
- `getByTag("enemy*")` matches `enemy`, `enemyBoss`; `getByTag("*boss*")` matches any
  tag containing `boss`.
- `getByTag(["enemy", "elite"])` needs both tags on the same object.

## Write functions (all async, all write `flags.tagger.tags`)

| Function | Effect |
| --- | --- |
| `Tagger.setTags(objects, tags)` | Replace all tags with these |
| `Tagger.addTags(objects, tags)` | Add tags, no duplicates |
| `Tagger.removeTags(objects, tags)` | Remove these tags (exact strings, no wildcards); deletes the flag if none are left |
| `Tagger.toggleTags(objects, tags)` | Remove the tags present, add the ones missing |
| `Tagger.clearAllTags(objects)` | Delete the flag (`unsetFlag`) |
| `Tagger.applyTagRules(objects)` | Apply the `{#}` and `{id}` rules to the existing tags and save (an object with no tags gets an empty array written) |

Each object is updated one at a time (one document update per object).

## Tag rules (TaggerHandler.rules)

| Token | Replaced by |
| --- | --- |
| `{#}` | Lowest positive integer not already used by a tag of the same pattern on the scene shown on the client's canvas. `guard_{#}` -> `guard_1`, `guard_2`, ...; gaps are refilled |
| `{id}` | A random 16-character Foundry ID (`foundry.utils.randomID()`). IDs are cached per tag text and position in the tag list: within one creation (including Token Attacher attached objects) and across `applyTagRules` calls until the next document creation, the same `{id}` tag at the same position gets the same ID |

The `{#}` lookup regex is built from the tag without escaping, so a tag that also
contains regex characters can match wrongly or throw.

Rules run automatically in `preCreate` for Actor (on the actor's own `flags.tagger.tags`), Token, Tile, Drawing, Wall,
AmbientLight, AmbientSound, MeasuredTemplate, Note and Region, unless the creating user
holds the "Don't apply tag rules on drop" key (default Left Ctrl). They do not run on
update.

## Integrations applied on create

- Token Attacher (if active): rules are applied to the objects stored in
  `flags.token-attacher.prototypeAttached` of the created document, recursively.
- Monk's Active Tile Triggers (if active): in `flags.monks-active-tiles.actions[i].data`,
  `location.name` / `entity.name` values starting with `[Tagger] ` and `location.id` /
  `entity.id` values starting with `tagger:` get the rules applied to the tag list after
  the prefix. The same happens for `flags.monks-active-tiles.entity.id` (stored as an
  object or as a JSON string).

Source: src/tagger.js, src/tagger-handler.js, docs/api.md at tag 1.6.0.
