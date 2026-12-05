# PF2e Dailies 4.24.0: public API (`game.dailies.api`)

This is taken from `src/main.ts` and the `dailies.Api` type in foundry-helpers. It is
newer than the wiki's API page. Only browser-side code can call it, meaning a module
command. The assistant cannot call it directly.

| Member | Signature | Notes |
|---|---|---|
| `canPrepareDailies` | `(actor) => boolean` | Returns true when the actor is a character and `flags.pf2e-dailies.rested !== false`. |
| `openDailiesInterface` | `(actor) => Promise<void>` | Opens the preparation window on the calling client. It does nothing unless the caller owns the actor and the actor can prepare. |
| `getDailiesSummary` | `(actor) => string` | Returns the `tooltip` flag HTML, or a localized "not rested" message. |
| `getDisabledDailies` | `(actor) => Record<string, boolean>` | The flattened `disabled` flag. Keys look like `dailies.familiar`. |
| `staves.getData` / `spellServers.getData` | `(actor) => ActivationFlag \| undefined` | Returns the validated `extra.dailies.staves` or `extra.dailies.servers` flag. |
| `staves.getItem` / `spellServers.getItem` | `(actor) => item \| null` | Returns the inventory item referenced by `staffId`. |
| `staves.canCastRank` / `spellServers.canCastRank` | `(actor, rank) => boolean \| null` | Returns null when nothing valid is prepared or the item is gone. Rank 0 is always true; ranks above the actor's max rank are false; a staff with 0 charges is false. Otherwise true if charges >= rank, or, when not `expended`, if any spontaneous entry has an unspent slot of that rank or higher. |
| `staves.setChargesValue` / `spellServers.setChargesValue` | `(actor, value?) => Promise \| undefined` | Writes `extra.dailies.<type>.charges.value`, clamped to 0..max. With no value, it refills to max. Returns undefined (no write) when nothing is prepared or the value already equals the current one. |
| `commander.getTactics` | `(actor) => string[]` | Returns the prepared tactic item ids. |
| `commander.isTacticAbility` | `(item) => boolean` | Returns true for an `action` item with the `tactic` trait. |
| `animist.getConfigs` | `(actor) => {lore, lores, spells, signatures}` | Remove lore suffix / show lores / show spells / make apparition spells signature. Missing values default to true. |
| `animist.getVesselsData` | `(actor) => {entry, primary[]} \| undefined` | Returns the animist focus entry and the primary vessel spell ids. |
| `retrain` | `(actor, selectedId, "vessel"\|"tactic")` | `selectedId` is the unprepared item to swap in; the dialog asks which prepared one it replaces, updates the flag and posts a chat card. Needs a user to answer the dialog. |
| `createRetrainBtn`, `retrainFromElement` | DOM helpers | For sheet integration. |
| `registerCustomDailies` | `(dailies[]) => void` | For other modules. Registers dailies under `module.<key>`. |
| `registerHomebrewEntries` | `({familiar?: string[], animist?: string[]})` | Adds homebrew entries for the session. They are not saved. |
| `dailyHelpers.*` | `createComboSkillDaily`, `createLoreSkillDaily`, `createLanguageDaily`, `createResistanceDaily`, `createScrollChainDaily` | Daily factories for daily authors. |
| `utils` | object | The helpers that get injected into custom daily code. |
