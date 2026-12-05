# Tagger in the v14 Placeables sidebar

The Placeables sidebar tab (Foundry v14) lists the tokens, tiles, drawings, walls,
regions, lights, sounds and notes of the scene on the canvas. Tagger adds two things.
Both are UI only. You cannot drive them; explain them to the GM, or reproduce a search
by reading `flags.tagger` (see SKILL.md, Inspect).

## Tag pills

Every entry that has tags shows them as pills under its name. Nothing to configure.
Pills refresh when an object's `flags.tagger` changes, including changes you make
with `update-document`.

## `tag:` search

The search box (its placeholder gets the hint "(tag:foo)") accepts tag terms mixed
with the normal name search:

| Query | Shows |
| --- | --- |
| `goblin` | Entries whose name contains "goblin" (normal Foundry search) |
| `tag:enemy` | Entries with a tag containing "enemy" |
| `tag:"boss fight"` | Tag containing the phrase "boss fight" (quote tags with spaces) |
| `tag:enemy tag:elite` | Entries with both a tag matching "enemy" and one matching "elite" |
| `tag:enemy goblin` | Tag matching "enemy" and name containing "goblin" |
| `tag:foo*` | Tag matching `foo` then anything (anchored wildcard, like the API) |

Rules: always case-insensitive. Without `*` a term is a substring match. With `*` the
whole tag must match the pattern (`*` = anything), and regex characters in the term are
escaped (unlike the API). An empty `tag:` or `tag:""` is ignored.

## Pill colours during a search

| Colour | Meaning |
| --- | --- |
| Neutral (light cream, or dark in the dark theme, like the config tag boxes) | No `tag:` search is active. Tooltip: "Tagger \| Search with tag:<tag>" |
| Green | The tag matches a search term exactly (whole tag, case-sensitive, `*` wildcard). For terms without regex characters, `Tagger.getByTag(term)` with default options returns this entry |
| Amber | Matches only because the sidebar ignores case or allows substrings. `Tagger.getByTag(term)` with default options will NOT return it. Tooltip: "Tagger \| Partial match" |
| Gray | The entry is shown because another tag matched; this tag matches no search term. Tooltip: "Tagger \| Doesn't match search" |

To make a macro or MATT action find what the sidebar shows, the README suggests
`caseInsensitive: true`, `*enemy*`, or both. With plain stored data the fix is usually
to rename the tag so case and spelling match exactly.

Source: src/sidebar-tab.js, README.md at tag 1.6.0.
