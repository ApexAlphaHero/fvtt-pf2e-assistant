---
name: pf2e-dailies
description: PF2e Dailies (module id pf2e-dailies) automates daily preparations for pf2e characters through a teacup icon on the character sheet. It handles familiar abilities, prepared staves and spell servers (charges), animist apparitions, commander tactics, Mind Smith, scroll caches, flexible skills, languages and resistances. Use when the GM mentions dailies, PF2e Dailies, the teacup, daily preparations, a dailies chat summary, temporary items, staff charges, a daily that is missing or disabled, homebrew familiar abilities, custom dailies, or rest-for-the-night cleanup.
---

# PF2e Dailies (pf2e-dailies 4.24.0)

The flag and setting namespace is `pf2e-dailies`. The script API is `game.dailies.api`, not
`game.modules.get(id).api`. The module needs `lib-wrapper`. All of its interaction is UI
that runs in a browser: the preparation window, the per-character Config window, the
Homebrew and Custom Dailies menus, and the retrain dialogs. You cannot click any of that.
You can read and edit the stored data, and you can ask the GM to click.

## What it does in play

- **Teacup icon** (a mug-and-saucer icon): added to the hit-points block in the sidebar
  of the pf2e character sheet. It is active only when the character is
  "rested", which means flag `rested` is not `false`. Clicking it opens the
  **preparation window**. Only owners of the actor can open it. When the icon is
  inactive, its tooltip shows the summary of the last preparation.
- **Preparation window**: one block per daily that applies to the character. A daily
  applies when the character has the item it is keyed on (feat, feature, equipment), or
  when its condition passes. Physical items must be invested if they are investable.
  Row types: `input` (free text), `select` (if several selects share options, a pick in
  one can be removed from the others), `combo` (select or free text, for example a skill
  or a lore), `drop` (drag a compendium link onto the row; a magnifier opens the
  compendium browser), `random` (the module rolls it at Accept), `alert` (a red circle;
  the window cannot be accepted until the issue is fixed, for example creating the
  Mind Weapon), and `notify` (information only). Most choices are saved and are pre-filled
  the next day.
- **Accept** does the following. It first creates the new items, then applies one
  grouped update (actor flags, item updates, item deletions), then posts the chat card:
  - It creates **temporary items** (feats, spells, scrolls, spell gems, spellcasting
    entries) flagged `temporary: true`. Familiar abilities are created on the familiar
    actor, also flagged `temporary: true`. Lores and skills are usually rule elements,
    not items.
  - It adds rule elements to existing items. Each one is tagged with the key
    `"pf2e-dailies": "<dailyKey>"` inside the rule object.
  - It may delete or replace items. Items deleted "temporarily" go into
    `temporaryDeleted` and come back at rest. Other deletions are permanent: a
    consumed ration, and the original feat that the `wandering` daily replaces.
  - It updates focus points when it added focus spells.
  - It writes the actor flags (see the data model below).
  - It posts a **chat summary** as the character, with links to every item involved.
  - It sets `rested: false`.
- **Rest for the Night**: the module wraps `game.pf2e.actions.restForTheNight`. After the
  system rest, it does the following for each character:
  - It runs each applicable daily's rest hook. The familiar daily's hook deletes the
    temporary abilities on the familiar.
  - It deletes every item flagged `temporary`.
  - It strips every rule element that contains the key `pf2e-dailies`.
  - It recreates the items stored in `temporaryDeleted`.
  - It sets `rested: true` and deletes `addedItems`, `flaggedItems`, `extra`, `tooltip`
    and `temporaryDeleted`.
  Saved row choices stay. The cleanup runs only through the system's rest action
  (`game.pf2e.actions.restForTheNight`), and only when that action actually rested
  someone (returned chat messages).
- **Config window**: the "Config" button in the header of the preparation window. It has
  a checkbox per daily to enable or disable it for this character. Some dailies also have
  extra options: the familiar daily has a "number of abilities" slider. The animist
  daily has four checkboxes: `lore` ("Remove Lore Suffix"), `lores` ("Show Lores
  Summary"), `spells` ("Show Spells Summary") and `signatures` ("Set Signature Spells",
  which marks every apparition spell as a signature spell).
- **Staves and spell servers**: after preparation, the character sheet's Activations
  area shows a *virtual* spellcasting entry for the prepared staff or spell server.
  That entry is built from the actor flag. It is not a stored item. Casting from it
  spends charges in the flag. The staff must be equipped to cast. On NPC sheets the
  module adds a "Generate Spellcasting Entry" wand button to staves and spell servers.
  The button creates a real `charges` spellcasting entry. The module adds the
  preparation type `charges` to `CONFIG.PF2E.preparationType`.
- **Retrain buttons**: "Exchange Primary Vessel" (animist) and "Exchange Tactic"
  (commander) are on the sheet. Tactic actions that were not prepared are greyed out on
  the Actions tab and carry the Exchange button. The button opens a dialog in the
  browser, swaps an id in the flag, and posts a chat card.
- **Sheet markers**: on the character sheet, items listed in `addedItems` are
  highlighted if the user setting `addedHighlight` is on. On the familiar sheet,
  temporary abilities are always highlighted. Items the module touched get a
  pennant-flag icon with a tooltip that names the daily.

The full list of built-in dailies and their keys is in [dailies.md](dailies.md).

## Data model

All of the data is stored in flags under `flags.pf2e-dailies`. Daily keys are prefixed:
`dailies.<key>` for built-in dailies, `custom.<key>` for world custom dailies, and
`module.<key>` for dailies that other modules register. Because the key contains a dot,
it nests in the flag object. For example, `dailies.familiar` is stored as
`flags.pf2e-dailies.dailies.familiar`.

### Actor flags (character)

| Path under `flags.pf2e-dailies` | Type | Meaning |
|---|---|---|
| `rested` | boolean | `false` after Accept and `true` after Rest for the Night. If it is missing, the character counts as rested. The teacup is active only when the value is not `false`. |
| `dailies.<key>.<rowSlug>` | string, or `{selected, input}` for combo, or `{uuid, name}` for drop, or `true` for notify | The saved choice for each row of a built-in daily. It pre-fills the next preparation. |
| `custom.<key>.<rowSlug>`, `module.<key>.<rowSlug>` | same | The same thing for custom and module dailies. |
| `disabled.dailies.<key>` | `true` | The daily is turned off for this character. A missing key means the daily is enabled. |
| `config.dailies.familiar.familiar-range` | `{value:number, max:number}` | The number of familiar abilities to choose. `max` is the actor's familiar ability count at the time it was saved. |
| `config.dailies.animist.{lore,lores,spells,signatures}` | boolean | Animist options (remove lore suffix, show lores in summary, show spells in summary, make apparition spells signature). A missing value means `true`. |
| `extra.dailies.staves` | `{staffId, charges:{value,max}, expended:boolean, spells:[SpellSource...], statistic?:{slug,tradition}}` | Today's prepared staff. `staffId` is the embedded item id. |
| `extra.dailies.servers` | same shape | Today's prepared spell server. |
| `extra.dailies.commander-tactics.tactics` | string[] | Item ids of the prepared tactic actions. |
| `extra.dailies.animist.primaryVessels` | string[] | Spell item ids of the primary vessels. |
| `addedItems` | string[] | Ids of the temporary items added today. They are used for highlighting. |
| `flaggedItems` | `{ [itemId]: string[] }` | Existing items that a daily touched, with the label of each daily. |
| `temporaryDeleted` | `{ [itemId]: ItemSource }` | Items removed for the day. They are recreated at rest. |
| `tooltip` | HTML string | The enriched summary of the last preparation. The teacup tooltip and `getDailiesSummary` show it. |

### Item flags

These are written on embedded items that the module creates:

| Path under `flags.pf2e-dailies` | Meaning |
|---|---|
| `temporary: true` | Deleted at the next Rest for the Night. This also applies to familiar actions. |
| `daily: "<prefixed key>"` | The daily that created the item. |
| `grantedBy: "<itemId>"` | The parent feat of a feat the module granted. The parent also gets `flags.pf2e.itemGrants.<slug>`. |
| `identifier`, `rank`, `signature` | Used to link spells to a spellcasting entry the module created. The animist focus entry has `identifier: "animist-focus"`. |
| `isPrimary` | Marks an animist primary vessel spell. |
| `material` | Warshard: the weapon's original `system.material`, kept so it can be restored. |

Rule elements added to existing items are not flags. They are entries in
`system.rules[]` that carry the property `"pf2e-dailies": "<dailyKey>"`.

## Settings

Read the current values with `get-settings {"module":"pf2e-dailies"}`. Never assume them.

| Key | Scope | Default | Effect |
|---|---|---|---|
| `partyMembers` | world | `true` | Applies when a daily needs a list of characters. When this is on and the character is in a party, only members of the character's parties are used. Otherwise all player-owned characters are used. |
| `addedHighlight` | user | `true` | Highlights today's added items on the character sheet (the familiar sheet highlights temporary abilities regardless). Because it is per user, `set-setting` changes only the GM's own value. |
| `homebrewEntries` | world, hidden | `{}` | `{ familiar?: string[], animist?: string[] }`. Each entry is either a compendium pack id (an Item pack) or an item UUID. Familiar entries must be `action` items and animist entries must be `feat` items. Edited through the Homebrew Settings menu. |
| `customDailies` | world, hidden | `[]` | `[{key, code, schema}]`, where `code` is JavaScript that the module runs. Edited only through the Custom Dailies "Register" menu. |

The menus are under Configure Settings → PF2e Dailies: **Homebrew Settings** and
**Custom Dailies**. Both are GM only.

## Inspect

- Check that the module is active and its version: `list-modules {"activeOnly":true}`. Look
  for `pf2e-dailies`.
- Find a character: `find-actors {"query":"Valeros","type":"character"}`.
- Read all of the dailies state: `get-document-raw {"uuid":"Actor.<id>","path":"flags.pf2e-dailies"}`.
  If the result is too large, the staff spell sources can make it big. In that case,
  narrow the path. For example:
  - `{"uuid":"Actor.<id>","path":"flags.pf2e-dailies.rested"}`. Report `false` as
    "already prepared today, needs Rest for the Night". Report `true` or missing as
    "can prepare".
  - `{"uuid":"Actor.<id>","path":"flags.pf2e-dailies.disabled"}`
  - `{"uuid":"Actor.<id>","path":"flags.pf2e-dailies.extra.dailies.staves.charges"}`
  - `{"uuid":"Actor.<id>","path":"flags.pf2e-dailies.tooltip"}`. This is the last
    summary as HTML.
- Find the temporary items: run `get-actor {"actor":"<name or uuid>","includeItems":true}`.
  Then compare the item ids with `flags.pf2e-dailies.addedItems`. You can also read
  `get-document-raw {"uuid":"Actor.<id>.Item.<itemId>","path":"flags.pf2e-dailies"}` and
  look for `temporary: true`.
- Find the rule elements the module injected: `get-document-raw {"uuid":"Actor.<id>.Item.<itemId>","path":"system.rules"}`.
  Look for entries that contain the key `pf2e-dailies`.
- Read the homebrew lists: `get-settings {"module":"pf2e-dailies"}` and the value of
  `homebrewEntries`.

## Change

Every write uses an approval tool. Give the GM a clear `reason`.

- **Let a character prepare again without resting.** This is unsafe while temporary items
  exist, because Accept would add a second set. Prefer asking the GM to use Rest for the
  Night on the sheet. Reset only the flag when the character has no temporary items. For
  example, the flag can be stuck after the GM deleted the items by hand:
  `update-document {"uuid":"Actor.<id>","changes":{"flags.pf2e-dailies.rested":true},"reason":"Re-enable PF2e Dailies teacup for <name>"}`
- **Disable a daily for a character:**
  `update-document {"uuid":"Actor.<id>","changes":{"flags.pf2e-dailies.disabled.dailies.familiar":true},"reason":"..."}`
- **Re-enable a daily:**
  `update-document {"uuid":"Actor.<id>","changes":{"flags.pf2e-dailies.disabled.dailies.-=familiar":null},"reason":"..."}`
- **Set the number of familiar abilities.** Set `max` to the actor's current familiar
  ability count. If the saved `max` differs from the current count, the module shifts
  `value` by the difference (clamped to 0..count).
  `update-document {"uuid":"Actor.<id>","changes":{"flags.pf2e-dailies.config.dailies.familiar.familiar-range":{"value":4,"max":6}},"reason":"..."}`
- **Animist options:** `update-document {"uuid":"Actor.<id>","changes":{"flags.pf2e-dailies.config.dailies.animist.spells":false},"reason":"..."}`.
  The same works for `lores`, `lore` and `signatures` (see the data model for meanings).
- **Set staff or spell-server charges.** Read `charges.max` first and clamp the value to
  0..`charges.max` yourself; keep it a number:
  `update-document {"uuid":"Actor.<id>","changes":{"flags.pf2e-dailies.extra.dailies.staves.charges.value":3},"reason":"..."}`. For a spell server, use
  `...extra.dailies.servers.charges.value`. To refill, set the value to `charges.max`.
  You can also use the module command `set-activation-charges`, if it is installed.
- **Change a saved choice for the next preparation:** edit
  `flags.pf2e-dailies.dailies.<key>.<rowSlug>`. Read the existing value first and keep the
  same shape. This does not change today's items.
- **Add homebrew familiar abilities or animist apparitions.** Prefer that the GM uses the
  Homebrew Settings menu. If you are asked to do it yourself, read the current value,
  append to it, and keep the other index:
  `set-setting {"module":"pf2e-dailies","key":"homebrewEntries","value":{"familiar":["world.my-familiar-abilities","Compendium.world.x.Item.abc"],"animist":[]},"reason":"..."}`.
  Each entry must be an Item pack id or an item UUID of the right type (`action` or
  `feat`). Entries that do not match are silently ignored.
- **Party scope:** `set-setting {"module":"pf2e-dailies","key":"partyMembers","value":false,"reason":"..."}`.

## Only possible in the module's UI

Ask the GM to do these. Do not try to replicate them with document writes:

- Making today's preparations. You cannot run the Accept logic. The module command
  `open-interface`, if it is installed, only opens the window on the GM's screen.
- Undoing a preparation, which happens only through the pf2e system's Rest for the
  Night action on the character sheet.
- Retraining a primary vessel or a tactic. The dialog posts a chat card.
- Generating an NPC staff entry, with the wand button on the NPC inventory.
- Writing or editing custom dailies.

## Pitfalls

- **Never write `customDailies` with `set-setting`.** Its `code` field is JavaScript that the
  module executes for every user. Send the GM to the Custom Dailies menu. Read the
  setting only to list keys. Custom dailies with a `schema` older than `3.0.0` are
  skipped, and the GM sees an "incompatible" warning.
- Do not delete temporary items by hand unless the GM asks. After that, also check
  `temporaryDeleted` and the `pf2e-dailies` rule elements, because only a rest cleans
  those up. Deleting items without resting leaves stripped rule elements in place. Some
  dailies remove the item's own system rule elements, and a rest does not put them
  back: `ancestral-longevity`, `ageless-spirit`, `ancient-memories`, `flexible-studies`
  (all rules), and `thaumaturge-tome`, `elementalist`, `proteankin` (all rules except
  `FlatModifier`). If the GM stops using such a daily, the affected item must be
  replaced from the compendium.
- The staff spellcasting entry is virtual. `get-actor` may list it under spellcasting,
  but it has no item document. Edit the charges through the flag, not through an item.
  The flag is validated on read. A malformed `extra.dailies.staves` (wrong types, or a
  missing `staffId` item) makes the entry disappear.
- `rested` is checked with `!== false`. A character that never prepared counts as rested.
- Only owners can open the window. A familiar daily appears only when the character
  owns its familiar (`actor.familiar.isOwner`).
- Investable items that are not invested do not trigger their daily.
- The wiki's API page is older than the code. Use the namespaced API in
  [api.md](api.md). Examples: `staves.setChargesValue`, not `setStaffChargesValue`, and
  `animist.getConfigs`.
- The wiki lists a Ganzi Heritage daily, but 4.24.0's source has no such daily. Do not
  promise it.
- Changes to settings take effect without a reload. `customDailies` re-parses on change.
- Module compatibility: Foundry 14.360–14, pf2e ≥ 8.6.0. It also supports `sf2e`.

Source: https://github.com/reonZ/pf2e-dailies at tag 4.24.0 (commit 7dee638), and the wiki
repo pf2e-dailies.wiki at 80bdd41. Helper library foundry-helpers at 7a5ad96.
