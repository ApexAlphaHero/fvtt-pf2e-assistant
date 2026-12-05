---
name: pf2e-modifiers-matter
description: PF2e Modifiers Matter (pf2e-modifiers-matter) colours the bonuses and penalties on pf2e check chat cards that changed the degree of success, adds "Target has / Caster has" DC-modifier text, and can flag "Has potential!" for Amped Guidance, Nudge Fate or Guardian's Deflection. Use when the GM mentions Modifiers Matter, green/red/orange highlighted modifiers, "did off-guard matter", why a buff or condition was (not) highlighted, ignored labels, Beginner Mode, highlight potentials, or the modifiersMatter hook.
---

# PF2e Modifiers Matter (v1.16.9)

## What it does in play

- Runs on `preCreateChatMessage` in the browser of whoever makes the roll. It rewrites the new message's
  `flavor` HTML before the message is saved. It does not change the roll, the DC, or the outcome.
- It only processes messages where `flags.pf2e` (or `flags.sf2e`) has `modifiers`, `context.dc` and `context.actor`,
  and `context.type` is not `"flat-check"`. A roll with no DC (no target, no DC given) gets no highlights.
- It compares the roll total with the DC, then works out which temporary modifiers changed the degree of success.
  Natural 1 and natural 20 are counted.
- Modifiers on the **roll** come from `flags.pf2e.modifiers`. Modifiers on the **DC** are read from the current
  actor data when the message is created:
  - Strike (DC slug `armor`/`ac`) with a target: the target's AC modifiers. The worn armor is excluded. Off-guard
    from flanking (`target:condition:off-guard` roll option) is added as a -2 circumstance modifier.
  - Save against a spell (origin item type `spell`): the caster's spellcasting DC modifiers (e.g. frightened, stupefied).
  - Origin item with category `class`: the actor's class DC. The source has a TODO saying this broke around pf2e 6.3.1,
    so it may not fire.
  - Other check with a target and a DC slug: the target's save/skill/perception DC modifiers.
  - DC slug `exploit-vulnerability` (pf2e-thaum-vuln module): no DC modifiers.
  - Anything else (e.g. inline `@Check` buttons): no DC modifiers.
- Each relevant modifier gets one significance value. In the code (and its CSS colours):
  | value | meaning | colour |
  |---|---|---|
  | `ESSENTIAL` | a bonus whose removal alone would change the outcome | strong green |
  | `HELPFUL` | a bonus not needed on its own, but removing all non-essential bonuses would change the outcome | yellow-green |
  | `HARMFUL` | a penalty whose removal alone would change the outcome | red |
  | `DETRIMENTAL` | a penalty not needed on its own, but removing all non-harmful penalties would change the outcome | orange |
  A DC penalty (e.g. the target's off-guard -2) helps the roller, so it counts as a bonus; a DC bonus counts as a penalty.
  Note: the comments in `scripts/pf2emm-types.mjs` swap HARMFUL and DETRIMENTAL, and the README calls it "HURTFUL",
  which does not exist. The code and CSS above are what actually runs.
- Output in the card:
  - matching `span.tag` modifier tags get the classes `pf2emm-highlight pf2emm-is-<SIGNIFICANCE>`;
  - a `<div data-visibility="gm|all">Target has: / Caster has: / Actor has: <b>…</b></div>` inserted before
    `div.degree-of-success`, holding `span.pf2emm-suffix pf2emm-is-<SIGNIFICANCE>` entries;
  - optionally `<span class="pf2emm-potential has_potential_1_status|has_potential_2_status|has_potential_2_circumstance_ac">(Has potential!)</span>`.
    It is added (in the roller's browser) only when one of those bonuses would change the outcome, and is hidden by CSS
    unless the viewer's own `highlight-potentials-preset` client setting selects that preset.
- When anything mattered it fires `Hooks.callAll('modifiersMatter', {rollingActor, actorWithDc, targetedToken,
  significantModifiers, chatMessage})`. Each `significantModifiers` entry is
  `{appliedTo: 'roll'|'dc', name, sourceUuid, value, significance}`. Modules such as PF2e Animations and
  PF2e Rules Lawyer listen to this hook.

What is never highlighted: permanent or build modifiers. That covers ability modifiers, proficiency, `base` (also
Weak/Elite), ABP potency, battle forms, multi-strike penalties, item bonuses from non-Effect items, and NPC template
labels. Fundamental runes, MAP, armor check penalty and bomb item bonus show only in Beginner Mode. Full lists are in
[ignored-modifiers.md](ignored-modifiers.md). pf2e also hides non-stacking duplicates (e.g. frightened vs sickened),
so only the one that applied can be highlighted.

## Data model

- The module stores **no flags** on any document and has no compendium or journal data. Its only state is:
  1. its 6 settings (below);
  2. the edited `flavor` HTML of chat messages created while it was active.
- To check a past card, read the message's `flavor` and the pf2e roll context:
  - `flavor`: look for `pf2emm-is-ESSENTIAL|HELPFUL|HARMFUL|DETRIMENTAL` (`pf2emm-is-NONE` = listed defence modifier that did not matter), `pf2emm-suffix`, `pf2emm-potential`;
  - `flags.pf2e.modifiers`: array of `{label, slug, modifier, type, enabled, ignored, source}`;
  - `flags.pf2e.context.dc` (`value`, `slug`), `flags.pf2e.context.target` (`actor`, `token` UUIDs),
    `flags.pf2e.context.options`, `flags.pf2e.origin` (`uuid`, `type`).
- For sf2e worlds the same data is under `flags.sf2e` instead of `flags.pf2e`.
- In-browser global (not reachable from the generic tools, only via the module commands below): `window.pf2eMm`, with
  `getSignificantModifiersOfMessage(msg)`, `checkIfChatMessageShouldHaveHighlights(msg)`, `parsePf2eChatMessageWithRoll`,
  `getDcModsAndDcActor`, `filterOutIgnoredModifiers`, `calcSignificantModifiers`, `checkHighlightPotentials`, `DEGREES`,
  and the ignore sets. `getSignificantModifiersOfMessage` does not skip flat checks itself.
  `window.pf2eMm.IGNORED_MODIFIER_LABELS` is the startup copy and does NOT include the setting's labels.

## Settings

Do not assume values. Always read them first:
`mcp__foundry__get-settings {"module":"pf2e-modifiers-matter"}`

| key | scope | type / default | effect |
|---|---|---|---|
| `enable-beginner-mode` | world | Boolean / `false` | Also highlight fundamental runes, MAP, armor check penalty, bomb item bonus |
| `always-show-highlights-to-everyone` | world | Boolean / `true` | Highlighted tags and the "Target has:" line get `data-visibility="all"`, so players see them even when pf2e's "show roll breakdowns" is off. If false, the DC line is GM-only. Reveals NPC conditions. |
| `additional-ignored-labels` | world | String / `"Example;Skill Potency"` | `;`-separated modifier **labels** to ignore. Exact, case-sensitive match. Spaces are NOT trimmed. |
| `always-show-defense-conditions` | world | Boolean / `false` | On Strikes, also list target AC modifiers that did not matter (uncoloured) |
| `ignore-crit-fail-over-fail-on-attacks` | client | Boolean / `false` | On Strikes, ignore modifiers that only moved fail <-> crit fail |
| `highlight-potentials-preset` | client | `disabled` \| `1_status` \| `2_status` \| `2_circumstance_ac` / `disabled` | Show "(Has potential!)" on rolls where a +1 status (Amped Guidance, Nudge Fate), +2 status (Amped Guidance 6th) or +2 circumstance to AC (Guardian's Deflection) would change the outcome |

Client-scoped settings belong to each browser. `set-setting` changes them only for the client running the assistant's
bridge (the GM's browser). Each player sets their own in Game Settings > Configure Settings > PF2e Modifiers Matter.
Note: `ignore-crit-fail-over-fail-on-attacks` is evaluated in the roller's browser, so the roller's value decides
what gets saved into the card for everyone.

## Inspecting with the tools

- Check that it is active and its version: `mcp__foundry__list-modules {"activeOnly":true}` → `pf2e-modifiers-matter` 1.16.9.
- Current settings: `mcp__foundry__get-settings {"module":"pf2e-modifiers-matter"}`.
- Explain one card: there is no tool to list chat messages, so ask the GM for the message ID (the `data-message-id`
  of the message element). Prefer the `explain-message` module command below if it is listed. Otherwise:
  - `mcp__foundry__get-document-raw {"uuid":"ChatMessage.<id>","path":"flavor","maxChars":6000}`
  - `mcp__foundry__get-document-raw {"uuid":"ChatMessage.<id>","path":"flags.pf2e.modifiers"}`
  - `mcp__foundry__get-document-raw {"uuid":"ChatMessage.<id>","path":"flags.pf2e.context.dc"}`
  - `mcp__foundry__get-document-raw {"uuid":"ChatMessage.<id>","path":"rolls"}` (the first roll's total and its first
    die term give the total and the natural die result)
  - Do the maths yourself: delta = total - DC. 0..9 is success, >=10 crit success, -1..-9 failure, <=-10 crit failure.
    A nat 20 raises the result one step; a nat 1 lowers it one step. Remove each enabled, non-ignored, non-filtered
    modifier and see whether the step changes.
- Why didn't X highlight? Check, in order:
  1. it did not change the outcome;
  2. its slug or label is on an ignore list ([ignored-modifiers.md](ignored-modifiers.md)) or in `additional-ignored-labels`;
  3. it is type `item` from equipment or a feat;
  4. pf2e disabled it as non-stacking (`enabled:false`);
  5. the roll had no DC or no target, so there were no DC modifiers;
  6. it was a flat check (skipped entirely), or a check from a button embedded in a Note (no DC modifiers);
  7. the card is older than a settings change.
- See what is on a target's AC/saves now: `mcp__foundry__get-actor {"actor":"<name or uuid>"}` and
  `mcp__foundry__get-selection` for the GM's targets.
- Demo a roll with a DC (roll modifiers only, since there is no target):
  `mcp__foundry__roll-check {"actor":"Ezren","check":"will","dc":20}`.

## Changing it with the tools

All of these show the GM an approval dialog. Each change affects only messages created afterwards. Existing cards are
never recomputed.

- Beginner Mode on:
  `mcp__foundry__set-setting {"module":"pf2e-modifiers-matter","key":"enable-beginner-mode","value":true,"reason":"Highlight runes/MAP for new players"}`
- Hide NPC defence info from players:
  `mcp__foundry__set-setting {"module":"pf2e-modifiers-matter","key":"always-show-highlights-to-everyone","value":false,"reason":"Keep target conditions GM-only"}`
- Ignore a label: read the current value first, then append with `;` and no spaces. Keep the existing entries:
  `mcp__foundry__set-setting {"module":"pf2e-modifiers-matter","key":"additional-ignored-labels","value":"Example;Skill Potency;Rage","reason":"Stop highlighting Rage"}`
  The label must match the modifier's `label` exactly as it appears in `flags.pf2e.modifiers` (localised text,
  e.g. "Frightened 1" includes the number). The setting re-applies immediately via onChange. No reload is needed.
- Always list target AC conditions:
  `mcp__foundry__set-setting {"module":"pf2e-modifiers-matter","key":"always-show-defense-conditions","value":true,"reason":"Show off-guard etc on every strike"}`
- GM's own potentials preset (client):
  `mcp__foundry__set-setting {"module":"pf2e-modifiers-matter","key":"highlight-potentials-preset","value":"2_circumstance_ac","reason":"GM plays a Guardian NPC ally"}`
- To make a homebrew buff count, it must be a pf2e modifier with a non-ignored slug and label. Use an Effect item
  with a `FlatModifier` rule element (e.g. type `status` or `circumstance`). Item bonuses only count when they come from
  an Effect item. Create it with `create-document` (Item of type `effect` on the actor) through the pf2e effect workflow
  you already use. The module itself needs nothing.
- There is nothing to `update-document`. The module has no flags. Do not edit message flavor to fake highlights.

## Module commands (if present)

Run `mcp__foundry__list-module-commands {"module":"pf2e-modifiers-matter"}`. If commands are listed, use them for
recomputing significance in the browser (both are read-only, no approval needed):
- `mcp__foundry__run-module-command {"module":"pf2e-modifiers-matter","command":"explain-message","args":{"message":"ChatMessage.<id>"},"reason":"Explain which modifiers mattered"}`
  (`message` accepts a ChatMessage UUID or a bare message ID);
- `mcp__foundry__run-module-command {"module":"pf2e-modifiers-matter","command":"recent-significant","args":{"limit":20},"reason":"List recent rolls where modifiers mattered"}`
  (`limit` 1-100, default 20). This also lists the message UUIDs, so it is the way to find an ID without asking the GM.

Both return `cardHighlighted`: whether the saved card flavor actually contains highlights. The recomputation re-reads
the actors' **current** state for DC modifiers and uses the current settings and ignore labels of the GM's browser, so
it can differ from what was saved at roll time. If they disagree, trust the saved flavor for what players saw.

## Pitfalls

- Highlights are written once, in the roller's browser, at message creation. Toggling a setting or fixing an ignore
  label does not update old cards. Re-roll to see the effect.
- `additional-ignored-labels` matching is exact. `"Example; Rage"` ignores `" Rage"`, not `"Rage"`.
- It matches label **text**, so a translated or renamed effect needs its displayed label.
- Unlinked tokens: the target is resolved from `context.target.token`. Targets must be set before rolling.
- Checks embedded in Notes (e.g. Stunning Fist's save button appended to a strike) get no DC highlights. This is a known
  pf2e limitation. Class DC support may be broken (source TODO).
- Flat checks (including persistent-damage checks) are skipped. Potentials never appear for flat checks.
- "Has potential" for +1/+2 status ignores outcomes that would become a critical success. +2 circumstance AC applies only to
  Strikes, and ignores outcomes that would become a critical failure. It does not check whether anyone has the ability
  or a reaction.
- Player visibility of the regular modifier tags still follows pf2e's metagame settings ("Show roll breakdowns",
  "Show results on attacks and saves"). Only highlighted tags and the DC line are forced visible by
  `always-show-highlights-to-everyone`.
- Supports pf2e (>= 7.0.0) and sf2e. Foundry minimum 13, verified 14. No v14-specific caveats appear in the source.
  It hooks `section.chat-sidebar` for the potentials CSS class.

Source: https://github.com/shemetz/pf2e-modifiers-matter at tag `1.16.9` (commit 67917bb76cbf51972c720b74d4ff808cd3f374f7); setting keys confirmed against a live world.
