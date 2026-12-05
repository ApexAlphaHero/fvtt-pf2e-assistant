# Extempore Effects duration rules (1.14.3)

How the module turns an item into `system.duration` ({value, unit, sustained, expiry}).
Use the same rules when building an effect by hand.

## Which text is parsed

1. Affliction (description has `<strong>Stage N`): duration text = "Maximum Duration X"
   if present, else "Onset X", else the parenthesised duration of the first stage
   paragraph. Then parsed as below, but `expiry` is forced to `turn-end`.
2. Item with `system.frequency`: from `frequency.per`. (Any item with a frequency, even an
   affliction, gets the name prefix "Expended: " instead of "Effect: ".)

| per | value | unit |
|---|---|---|
| PT1M | 1 | minutes |
| PT10M | 10 | minutes |
| PT1H | 1 | hours |
| PT24H | 24 | hours |
| day | 1 | days |
| PT1W | 7 | days |
| anything else | undefined (left unset) | undefined |

3. Otherwise `item.system.duration.value` text; if empty and
   `system.duration.sustained` is true, the text "sustained".

## Text rules (case-insensitive, first match wins, `expiry: turn-start`)

| duration text | value | unit | sustained |
|---|---|---|---|
| `sustained` | 10 | minutes | true |
| contains `sustained up to` (e.g. "sustained up to 1 minute") | the number | that unit | true |
| `unlimited` | 1 | unlimited | false |
| `varies` | 2 | unlimited | false |
| `until encounter ends`, or contains ` or more` | 1 | encounter | false |
| `until the start of your next turn` | 1 | rounds | false |
| contains `next turn` (e.g. "until the end of the target's next turn") | 2 | rounds | false |
| contains `daily preparation` | 1 | days | false |
| any other text containing a space, read as "<n> <unit>" (e.g. "10 minutes", "1 hour", "1d4 hours" -> 1) | parseInt of first word | second word pluralised; weeks -> days x7 | false |
| empty, description has "for 1 round" and no " rounds" | 1 | rounds | false |
| empty otherwise, or any other one-word text | 1 | unlimited | false |

Any text-rule result whose unit is not rounds/minutes/hours/days/unlimited/encounter is
reset to 1 unlimited (e.g. "1 year", "6 seconds", "until the end of your turn").
Frequency results are not checked this way.

## Fixed durations of other effect kinds

| kind | duration |
|---|---|
| Recharge roll | value = rolled number; unit from flavor: contains "days"/"hours"/"minutes", else rounds |
| Plain text message | 1 unlimited |
| Quick empty (Ctrl+Shift+E) | 1 unlimited |
| Itemless card | affliction rules if staged, else text rule for empty text |
