# PF2e Toolbelt 3.62.0 settings reference

Namespace `pf2e-toolbelt`. Key = `<tool>.<setting>`. Read the current values with
`get-settings {"module":"pf2e-toolbelt"}`, and change one with `set-setting` (approval).
All values default to off/`disabled` unless shown otherwise.

Legend: **W** = world scope. **U** = user (client-wide per user: set-setting changes only the GM's own value).
**R** = requires a reload of every client. **H** = hidden (`config:false`, managed by the module UI).
**GM** = registered for the GM only. **P** = registered for players only (not visible to the GM).

## Actionable
| Key | Scope | Type / values | Default | Effect |
|---|---|---|---|---|
| `actionable.actionable` | W | bool | false | Use button on all actions. Use adds roll option `origin:action:slug:use-action` |
| `actionable.action` | W | bool | false | Link a macro to actions and feats |
| `actionable.item` | W | bool | false | Link a macro to equipment and consumables |
| `actionable.spell` | W | bool | false | Link a macro to spells (the macro replaces the cast) |
| `actionable.physical` | W R | bool | false | `Actionable` rule element (virtual actions from equipped/invested items) |
| `actionable.cast` | W R | bool | false | `ItemCast` rule element (virtual spellcasting from items) |
| `actionable.use` | U | bool | false | Extra Use button on consumables with a custom message |
| `actionable.apply` | U | bool | false | The Use button auto-applies self-applied effects |

## Anonymous
| Key | Scope | Type / values | Default | Effect |
|---|---|---|---|---|
| `anonymous.action` | W R | bool | false | Anonymize NPC (no player owner) action cards for players |
| `anonymous.spell` | W R | bool | false | Anonymize NPC spell cards |
| `anonymous.traits` | W R | `disabled` `all` `blacklist` | disabled | Traits on anonymized cards: none, all, or all except curse/disease/fortune/incapacitation/misfortune/mythic |

## ARP (Automatic Rune Progression)
| Key | Scope | Type / values | Default | Effect |
|---|---|---|---|---|
| `arp.enabled` | W R | bool | false | Fundamental runes (and SF grades) by level, applied in data prep |
| `arp.force` | W R | bool | true | Always set runes from level (false = only raise runes that are too low) |
| `arp.price` | W R | bool | true | Subtract the fundamental rune price from the item price |
| `arp.shield` | W R | bool | false | Also give shields reinforcing runes |

## Auto Cover
| Key | Scope | Type / values | Default | Effect |
|---|---|---|---|---|
| `autoCover.coverEnabled` | W | `disabled` `manual` `both` `wall` `creature` | disabled | `manual` = no calculation, only the Override Cover select |
| `autoCover.wallOrigin` | W | number 0–0.5 step 0.05 | 0 | Origin spread points (0 = centre only) |
| `autoCover.wallTarget` | W | number 0–0.5 step 0.05 | 0 | Target spread points |
| `autoCover.wallDefaultMode` | W | `move` `none` `normal` | move | Default wall mode: cover if the wall blocks movement / never / always |
| `autoCover.wallDefaultLevel` | W | `lesser` `standard` `greater` | standard | Default wall cover level |
| `autoCover.creatureMode` | W | `any` `opposite` | any | Ray must cross any side, or 2 opposite sides of a token |
| `autoCover.creatureSide` | W | number 0.75–1 step 0.05 | 1 | Scale of token hitboxes used as obstacles |
| `autoCover.creatureDead` | W | bool | true | Dead creatures give no cover |
| `autoCover.creatureProne` | W | bool | true | Prone creatures give no cover |

## Better Sheet
| Key | Scope | Type / values | Default | Effect |
|---|---|---|---|---|
| `betterSheet.partyAsObserved` | W | bool | false | Party-alliance actors with Limited permission open as Observed |
| `betterSheet.showPlayers` | U GM | bool | false | "Show Players" button on the actor avatar |
| `betterSheet.sortList` | U | bool | false | Sort buttons on sheet lists |
| `betterSheet.retrainFeats` | U | bool | false | Retrain button on character feats |

## Better Chat
| Key | Scope | Type / values | Default | Effect |
|---|---|---|---|---|
| `betterChat.merge` | U | bool | false | Merge button on damage messages |
| `betterChat.inject` | U | bool | false | Inject button on damage messages |
| `betterChat.average` | U | `disabled` `standalone` `background` | disabled | Damage-luck indicator |

## Better Effects Panel / Inventory / Movement / Trade
| Key | Scope | Type / values | Default | Effect |
|---|---|---|---|---|
| `betterEffectsPanel.remove` | U | bool | false | Shift+Right-click an effect icon to clear its badge |
| `betterInventory.coins` | W R | bool | false | Coins weigh nothing |
| `betterInventory.dropped` | W R | bool | false | Dropped items do not count for Bulk |
| `betterInventory.improvised` | U | bool | false | Improvised weapon button |
| `betterInventory.mergeItems` | U | bool | false | Merge stacks button |
| `betterInventory.splitItem` | U | bool | false | Click the quantity to split a stack |
| `betterMovement.teleport` | U GM | `disabled` `enabled` `select` | disabled | Keybind+click teleports the selected tokens (`select` re-selects them afterwards) |
| `betterMovement.history` | U | bool | false | Do not record movement history |
| `betterTrade.invertTrade` | U P | bool | false | Players give items without Shift (Shift starts a trade) |

## Better Merchant
| Key | Scope | Type / values | Default | Effect |
|---|---|---|---|---|
| `betterMerchant.enabled` | W | bool | false | All merchant features (needs a GM online) |

## Character Importer / Condition Manager
| Key | Scope | Type / values | Default | Effect |
|---|---|---|---|---|
| `characterImporter.enabled` | W | `disabled` `gm` `all` | disabled | Who can use the Pathbuilder import |
| `conditionManager.enabled` | U | bool | false | Hold the keybind while dropping a condition to open the manager |

## Droppeth / Giveth
| Key | Scope | Type / values | Default | Effect |
|---|---|---|---|---|
| `droppeth.enabled` | W | bool | false | Drag physical items onto the canvas to drop them (bypasses the system trade) |
| `droppeth.light` | W | bool | true | A pile holding a single item uses that item's `TokenLight` rule element as its light |
| `giveth.effect` | W | `disabled` `ally` `all` | disabled | Players can drop effects/conditions on actors they do not own |

## Hero Actions
| Key | Scope | Type / values | Default | Effect |
|---|---|---|---|---|
| `heroActions.enabled` | W | bool | false | Hero Point Deck on character sheets |
| `heroActions.table` | W | string (RollTable UUID) | "" | Deck table. Empty = world copy of the system table, else the compendium table |
| `heroActions.count` | W | int 0–10 | 0 | 0 = one action per hero point. N = draw sets of N |
| `heroActions.trade` | W | bool | true | Characters can trade actions |
| `heroActions.private` | W | bool | false | Private draw messages, blind trades |

## Identify
| Key | Scope | Type / values | Default | Effect |
|---|---|---|---|---|
| `identify.enabled` | W | bool | false | Identification tracker and sheet integration |
| `identify.delay` | W | bool | false | Failed attempts last 24 h (false = reset on the next day) |
| `identify.identifyPartials` | W | bool | true | "Auto" also identifies similar variants |
| `identify.playerRequest` | W | bool | true | Players can send identify requests |

## Resource Tracker
| Key | Scope | Type / values | Default | Effect |
|---|---|---|---|---|
| `resourceTracker.enabled` | W R | bool | false | Enables the widget (toggle it in the left controls) |
| `resourceTracker.offline` | W R H | bool | true | (internal) |
| `resourceTracker.show` | U H | bool | false | Widget visible |
| `resourceTracker.position` | U H | `{x,y}` | {150,100} | Widget position |
| `resourceTracker.userResources` | U H | array of resources | [] | This user's resources |
| `resourceTracker.worldResources` | W H | array of resources | [] | Shared world resources |

## Roll Tracker
| Key | Scope | Type / values | Default | Effect |
|---|---|---|---|---|
| `rollTracker.enabled` | W R | bool | false | Record rolls (not when only one user is online) |
| `rollTracker.paused` | W H | bool | false | Recording paused |
| `rollTracker.session` | W H | string id | unset | Current session id (unset = no session) |
| `rollTracker.sessions` | W H | `{id: timestampMs}` | {} | Session start times |
| `rollTracker.encounters` | W H | `{id: timestampMs}` | {} | Encounter start times |
| `rollTracker.userRolls` | U H | array | [] | This user's roll records |

## Share Data / Target Helper / Unided
| Key | Scope | Type / values | Default | Effect |
|---|---|---|---|---|
| `shareData.enabled` | W R | bool | false | Share Data feature |
| `targetHelper.enabled` | W R | bool | false | Target Helper feature |
| `targetHelper.skipDice` | W | bool | false | Do not wait for Dice So Nice before updating save results |
| `targetHelper.targets` | U | bool | true | Add target rows to messages |
| `targetHelper.checks` | U | bool | true | Upgrade inline save prompt messages |
| `targetHelper.small` | U | bool | true | Small damage buttons |
| `targetHelper.expend` | U | bool | true | Expend-ammo button on area-fire/auto-fire messages |
| `targetHelper.template` | U | bool | true | Template Helper target popup |
| `targetHelper.colorblind` | U | bool | false | Colour-blind palette |
| `targetHelper.dismissTemplate` | U H | bool | true | Remembers the popup's "Remove Template" box |
| `unided.create` | W | bool | false | Copy the image to the unidentified image on item creation |
| `unided.update` | W | bool | false | Keep the unidentified image in sync when the image changes |

## Keybinds (Configure Controls, module "PF2e Toolbelt")
- Better Movement: "Teleport Tokens" and "Teleport Tokens (Unselect)" (GM).
- Better Tool: "Remove Region" deletes the visible, unlocked, owned region under the cursor.
- Condition Manager: "Manage Condition" (hold it before you start dragging).
None of these have a default the assistant can rely on. Point the GM to Configure Controls.
