---
name: pf2e-extempore-effects
description: pf2E Extempore Effects (module id pf2e-extempore-effects) turns a chat message (spell, action, feat, strike, affliction, recharge roll, plain text) into a temporary pf2e Effect item on the selected tokens, adds Ctrl+Shift+E quick empty effects, and posts reminders when effects expire as world time advances. Use when the GM says Extempore Effect, "make an effect from this spell/message", Apply Effect, mark a token as affected, secret/unidentified effect, affliction stage badge, expired effect notification, reapply expired effect, or pause clock on expiry.
---

# pf2E Extempore Effects (pf2e-extempore-effects 1.14.3)

Setting namespace: `pf2e-extempore-effects`. The module stores NO data of its own on
documents: the effects it makes are ordinary pf2e `effect` Items embedded on actors,
created with `flags: {}`. Everything it does is driven from the GM's browser UI
(chat right-click menu, a keybinding, the effects panel, a time-advance wrapper).
You cannot click those; you reproduce their result with documents, or use the
module commands listed below if the reviewer installed them (`list-module-commands`).

## What it does in play

- **"Extempore Effect" (chat message right-click menu)**, with tokens selected: builds an
  effect from the message and creates it on every controlled token's actor.
  - Source item: the item at `flags.pf2e.origin.uuid` whenever that flag is set (even if
    it no longer resolves), else `message.item`. Menu entry appears only if the message
    has an item/origin, is a recharge roll, or is plain text.
  - Strike with an empty description and `system.attackEffects.value` (e.g. Stinger):
    uses the actor's item whose slug is the first attack effect other than grab,
    knockdown, pull, push, rend (e.g. Scorpion Venom).
  - Messages with roll notes (`flags.pf2e.context.notes`): may use the item that
    owns the first matching roll note instead.
  - Name `Effect: <item name>`; `Expended: <item name>` when the item has a frequency.
  - Description = item's enriched description, prefixed `<h2>(Generated effect from
    @UUID[actor]{..} > @UUID[item]{..})</h2>`; for a spell with a spellcasting DC,
    "Fortitude/Reflex/Will save" and "<Skill> check" text become `@Check[...|dc:N]` links.
    `system.description.gm` copies the item's GM notes.
  - Duration parsed from `item.system.duration.value` text, the item frequency, or
    the affliction text. Rules: [durations.md](durations.md).
  - Afflictions (description contains `<strong>Stage N`): counter badge starting at 1
    with one label per stage ("Stage 1".."Stage N", or "[1/N]" with `short-stage-badge`),
    `expiry: "turn-end"`. Stages do NOT advance automatically.
  - Image: item image unless it is a default/action icon, else the owning actor's
    token/actor image, else a pseudo-random `icons/magic/...` image.
  - Level: `item.system.level`, else the owning actor's level. Slug
    `temporary-effect-<item slug>`.
  - Recharge roll (numeric result, flavor contains "charge" or is rounds/minutes/hours/
    days/empty): effect "Recharge", duration = rolled number in the unit named in the
    flavor (default rounds), image `icons/magic/symbols/symbol-lightning-bolt.webp`,
    slug `temporary-effect-recharge-<n>`, ALWAYS unidentified when a GM makes it.
  - Plain text message (no roll, no system data, no `<div`): effect named after the
    first 20 characters (+ "..." if longer), unlimited duration, slug
    `extempore-text-message-effect-<timestamp>`.
  - Origin item gone: if `origin.type` is `consumable`, tries
    `Compendium.pf2e.equipment-srd.Item.<id>`; otherwise (or if that fails, or a consumed
    spell) it parses the card HTML ("itemless" effect, slug from the `origin:item:slug:`
    roll option or `extempore-itemless-effect-<timestamp>`).
  - Hidden: menu is not shown on messages whose item/origin is an effect or condition.
- **"Apply Effect" (right-click on a message of an effect/condition item)**: copies
  that item (`item.toObject()`) onto each controlled token's actor.
- **Secret effects**: as GM, the effect gets `system.unidentified = hidden-by-default`,
  inverted while Ctrl or Alt is held. Players never create unidentified effects.
- **Open sheet**: holding the `open-effect-sheet-shortcut` modifier while clicking the
  menu entry opens the new effect's sheet; the same modifier + click on an icon in the
  pf2e effects panel opens that effect/condition's sheet. With the setting `disabled`,
  every plain click on an effects-panel icon opens the sheet (and blocks pf2e's own
  click), because neither modifier check applies.
- **Ctrl+Shift+E** (keybinding `quick-add-empty-effect`, needs exactly one selected
  token): creates "Quick_untitled_effect", unlimited duration, random icon, slug
  `extempore-temporary-effect-<n>`, and opens its sheet. Alt inverts secrecy.
- **Expiry reminders** (GM client only, when world time advances): for each tracked
  pf2e effect that expires, a notification, the effect's own chat card (GM-only roll
  mode if secret), and a "(Extempore Effects)" chat message "... has expired ...",
  whispered to GMs if secret. If pf2e `automation.removeExpiredEffects` is on, that
  message has a "Reapply effect?" button.
- **Pause on expiry** (`notifications-pause-for-expired-effects`): for advances over 6 s,
  the clock only advances to the expiry of the first effect in pf2e's effect tracker
  that expires within the advance (list order, not necessarily the earliest) and the
  GM gets a dialog: Revert to
  previous time / Stop here / Continue forward (closing it = continue).

## Data model

- Effect = embedded `Item` of `type: "effect"` on an Actor. Shape the module writes:
  ```json
  {"type":"effect","name":"Effect: Bless","img":"...",
   "system":{"tokenIcon":{"show":true},
     "duration":{"value":1,"unit":"minutes","sustained":false,"expiry":"turn-start"},
     "description":{"value":"<h2>(Generated effect)</h2>\n...","gm":""},
     "unidentified":false,"level":{"value":1},"slug":"temporary-effect-bless",
     "badge":{"type":"counter","value":1,"labels":["Stage 1","Stage 2"]}},
   "flags":{}}
  ```
  `duration.unit`: `rounds|minutes|hours|days|unlimited|encounter` (left unset when an
  item frequency is not one the module knows); `expiry`: `turn-start|turn-end`.
  `badge` only for afflictions. `createEffect` also copies `system.source` from the item.
- Recognise module-made effects only by markers (no flag): slug prefix
  `temporary-effect-`, `extempore-`, name "Quick_untitled_effect" / "Recharge",
  description starting `<h2>(Generated effect` or `<h2>(Generated Effect)` (English;
  other languages localise these), or `system.source.value` containing "created by
  pf2E Extempore Effects" (itemless and quick effects only; plain-text effects write it
  to `system.source.source.value` by mistake).
- Legacy flag `flags.pf2e-extempore-effects.hiddenFromPlayer` (boolean): pre-migration
  secrecy marker. Migration 2 converted `true` into `system.unidentified: true` and set
  the flag to `false`. Ignore it; secrecy is `system.unidentified`.
- Expiry messages: ChatMessage with `speaker.alias` "(Extempore Effects)",
  `flags.core.canPopout: true`; no module flags.

## Settings

Read current values with `get-settings {"module":"pf2e-extempore-effects"}`; never assume.

| key | scope | type / values | effect |
|---|---|---|---|
| `hidden-by-default` | world | Boolean, def false | GM-made effects are unidentified unless Ctrl/Alt held (inverted) |
| `randomize-image-if-default` | world | Boolean, def true | Registered, but 1.14.3 never reads it: random images are always used for boring icons |
| `open-effect-sheet-shortcut` | client | `shift_left_click` (def) / `ctrl_left_click` / `disabled` | modifier that opens the sheet; per-browser, set-setting changes only the client running the assistant bridge |
| `notifications-for-expired-effects` | world | `all_effects` (def) / `all_effects_even_in_combat` / `only_unidentified` / `disabled` | which expiries notify; `all_effects_even_in_combat` has no label (shows the raw i18n key) and in 1.14.3 behaves exactly like `all_effects` |
| `notifications-for-expired-effects-1-round` | world | Boolean, def false | when off, non-secret 1-round effects are skipped during combat-sized (<=6 s) advances |
| `notifications-sound-for-expired-effects` | world | String file path, def "" | sound played on expiry notice; "" = none |
| `notifications-pause-for-expired-effects` | world | Boolean, def false | stop clock at first expiry + dialog (not in combat, not when notifications disabled) |
| `short-stage-badge` | world | Boolean, def false | affliction badge labels "[n/N]" instead of "Stage n" |
| `migration-version` | world, hidden | Number | internal (3 = done). Never change |

The keybinding (Ctrl+Shift+E) is edited only in Foundry's Configure Controls UI.

## Inspect

- Effects on a creature: `get-actor {"actor":"Valeros","includeItems":true}` and look
  at items of type effect; or `find-actors {"query":"Valeros"}` then
  `get-document-raw {"uuid":"Actor.<id>.Item.<itemId>","path":"system"}`.
- Token on the map (unlinked NPC): `get-selection {}` or
  `list-placeables {"type":"tokens","query":"Goblin"}`, then the effect lives at
  `Scene.<s>.Token.<t>.Actor.<a>.Item.<i>`; read it with `get-document-raw` on that UUID.
- Settings: `get-settings {"module":"pf2e-extempore-effects"}`.
- Source item for an effect: `search-compendium {"query":"Bless","documentType":"Item"}`
  then `get-document {"uuid":"Compendium.pf2e.spells-srd.Item.<id>"}` to read the
  duration text and description.

## Change

All writes need GM approval; give a concrete `reason`.

- Create an extempore-style effect yourself (when no module command is available):
  read the source item, pick duration with [durations.md](durations.md), then
  ```json
  create-document {"documentName":"Item","parent":"Actor.<id>","reason":"Apply Bless effect from Extempore-style chat card",
   "data":{"type":"effect","name":"Effect: Bless","img":"icons/magic/light/beam-rays-yellow-blue-large.webp",
    "system":{"tokenIcon":{"show":true},
     "duration":{"value":1,"unit":"minutes","sustained":false,"expiry":"turn-start"},
     "description":{"value":"<h2>(Generated effect from @UUID[Compendium.pf2e.spells-srd.Item.<id>]{Bless})</h2>\n<p>...</p>"},
     "unidentified":false,"level":{"value":1},"slug":"temporary-effect-bless"}}}
  ```
  For an unlinked token, `parent` is the token's synthetic actor UUID
  (`Scene.<s>.Token.<t>.Actor.<a>`), not the world actor. Repeat once per target.
- Make secret / reveal: `update-document {"uuid":"Actor.<id>.Item.<i>","changes":{"system.unidentified":true},"reason":"..."}`.
- Advance an affliction stage: `update-document {..., "changes":{"system.badge.value":2}}`
  (value 1..labels.length). Change the duration to the new stage's yourself
  (`system.duration.value` / `.unit`); the module does not.
- Change duration: `{"system.duration.value":10,"system.duration.unit":"minutes"}`.
- Reapply an expired effect (the chat button is dead after a reload): rebuild it from
  its source item (or the module command) and `create-document` as above.
- Remove: `delete-document {"uuid":"Actor.<id>.Item.<i>","reason":"Effect ended"}`.
- Settings: `set-setting {"module":"pf2e-extempore-effects","key":"hidden-by-default","value":true,"reason":"GM wants secret effects by default"}`.
  `open-effect-sheet-shortcut` and `notifications-for-expired-effects` take one of the
  choice keys in the table; `notifications-sound-for-expired-effects` takes a file path
  or "".

## Module commands

Check `list-module-commands {"module":"pf2e-extempore-effects"}`. If present:
- `create-effect-from-item {itemUuid, targets, secret?}`: runs the module's own
  `pf2eExtempore.createEffect(item)` (duration parsing, affliction badge, check links,
  image) and creates the effect on each target actor/token UUID.
- `create-effect-from-message {messageId, targets, secret?}`: same as the chat
  right-click "Extempore Effect" for an existing chat message, with the same source
  choice (origin item, strike attack effect, roll-note item, compendium fallback for a
  used consumable, recharge roll, plain text, itemless card). Refuses messages the
  menu would not offer it on. Returns `kind`, name, duration and the created UUIDs.
- Both: omit `secret` and secrecy follows `hidden-by-default` (plus any key held in the
  bridge browser), except recharge effects, which are always secret; pass `secret` to
  force it.
Prefer these over hand-building data; fall back to `create-document` if absent.

## Pitfalls

- The chat menu, Ctrl+Shift+E, effects-panel click and expiry dialog are browser UI;
  you cannot trigger them. Expiry notices fire only in a GM client when world time
  advances (pf2e world clock or `game.time.advance`), not when you edit durations.
- Expiry notices skip, during advances of 6 s or less (treated as combat), non-secret
  effects with `expiry: "turn-end"` and non-secret 1-round effects (unless the
  1-round setting is on). Pause-on-expiry never applies to such advances.
- The "Reapply effect?" button is wired with a 500 ms timeout in the GM's client only
  and stops working after a page reload.
- The expiry message's badge text is effectively never shown (the code compares the
  badge object with 60).
- Duration parsing is heuristic and English-first. Dice durations take the leading
  number ("1d4 hours" -> 1 hour, "2d6 days" -> 2 days; the dice-simplifying regex never
  matches). Anything unparsed becomes 1 `unlimited`. Check the result.
- Afflictions are only labelled, not tracked: stage, saves and stage durations are manual.
- Module requires lib-wrapper; it also supports sf2e (uses `game.system.id` for flags).
- Settings changes take effect immediately (they are read on each use); no reload.

Source: https://github.com/shemetz/pf2e-extempore-effects at tag 1.14.3 (commit 8933f7e4a08609343c128f9875fa3dc4dad6343f), scripts/pf2e-extempore-effects.js, module.json, Readme.md, lang/en.json.
