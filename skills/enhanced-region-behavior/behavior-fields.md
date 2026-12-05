# Enhanced Region Behavior 1.5.0: `system` fields per behavior type

All fields live under `system.` of a `RegionBehavior` document. Every type also has
`system.events` (array of event names; see SKILL.md for the allowed events per type).

## enhanced-region-behavior.Music (UI: Music)

| Field | Type | Default | Meaning (from source) |
|---|---|---|---|
| `playlistName` | string | `""` | Playlist matched by exact name. If empty, songs are searched in all playlists |
| `songNames` | string | `""` | Comma-separated song names. The source splits on commas and trims each name |
| `playAll` | bool | false | true: play every matched song. false: play only the first match |
| `stop` | bool | **true** | Stop every playing playlist before starting |
| `playPlaylist` | bool | false | Play the whole `playlistName` playlist (ignores songs). Needs a valid playlistName |

Runs on the active GM client through a query. No GM online means nothing happens.

## enhanced-region-behavior.SoundEffect (UI: Sound Effect)

| Field | Type | Default | Meaning |
|---|---|---|---|
| `soundPath` | string (required) | `""` | Audio file path or Sequencer database sound path |
| `volume` | number 0-1, step 0.01 | 0.8 | Playback volume |

## enhanced-region-behavior.VisualEffect (UI: Visual Effect, needs Sequencer)

| Field | Type | Default | Meaning |
|---|---|---|---|
| `imagePath` | string (required) | `""` | UI label is "Effect Name". A Sequencer database path or an image or video file |
| `duration` | number >= 0 | 0 | Sent to Sequencer `.duration()`, which uses milliseconds. The UI hint wrongly says seconds |
| `scale` | number >= 0.1 | 1 | Effect scale. Relative to the token when `playAtTokenLocation` is set |
| `infinite` | bool | false | Persist until the behavior next fires or is deactivated (`behaviorDeactivated`) |
| `belowTokens` | bool | false | Draw below tokens |
| `playAtTokenLocation` | bool | false | Play at the triggering token instead of masking over each region shape |

Default events: `["behaviorDeactivated"]`. Effect name: `VisualEffectRegion-<behaviorId>`.

## enhanced-region-behavior.Elevation (UI: Elevation)

| Field | Type | Default | Meaning |
|---|---|---|---|
| `elevation` | number (required) | 0 | Elevation applied to the remaining waypoints of the triggering move |

Allowed events: `tokenEnter`, `tokenExit` only.

## enhanced-region-behavior.Journal (UI: Open Journal)

| Field | Type | Default | Meaning |
|---|---|---|---|
| `journalId` | JournalEntry UUID | unset | Entry to show. Takes priority over `journalName` |
| `journalName` | string | `""` | Entry matched by exact name, used only when `journalId` is empty |
| `journalPageId` | JournalEntryPage UUID | unset | Page to show. Takes priority over both of the above |
| `showToAll` | bool | false | Also show to all users, not only the triggering user |

`migrateData` converts bare ids to UUIDs (`JournalEntry.<id>`, `<journalUuid>.JournalEntryPage.<id>`).

## dnd5e-only types (not registered on pf2e)

`enhanced-region-behavior.Trap` (fields: `automateDamage`, `saveDC`, `saveAbility`, `skillChecks`,
`damage`, `savedDamage`, `damageType`, `saveFailedMessage`, `saveSucceededMessage`,
`triggerBehaviorOnSave`, `triggerBehaviorOnFail`) and `enhanced-region-behavior.TriggerAction`
(`itemId`). They are listed for recognition only. Do not create them on pf2e. If a document with
such a type exists (e.g. imported from a 5e world), it has no data model here. Offer to delete it or
leave it alone.
