# PF2e Workbench settings reference (v7.7.5)

All keys are in namespace `xdy-pf2e-workbench`. Submenu settings are registered with `config: false`, so they
appear only inside the module's submenus (Configure Settings -> PF2e Workbench -> the section buttons) and
get-settings reports them with `shownInMenu: false`. "reload" = registered with `requiresReload: true`.
Always read the live values with get-settings; the defaults below are only the shipped defaults.
Client-scope settings live in each user's browser; set-setting changes them only for the browser the
assistant runs through (normally the GM's), never for players.

Quirk: `reminderCannotAttack` is typed String but its registered default is boolean `false` (may read back as
`false` or `"false"`); both mean off. Valid values to write: `"no"`, `"reminder"`, `"cancelAttack"`.

## NPC Mystification (npcMystificationSettings)

| key | scope | type | default | choices | reload | name / hint |
|---|---|---|---|---|---|---|
| `npcMystifier` | world | Boolean | `false` |  | yes | **Enable npc mystifier.** - Check to enable token mystifier, renaming tokens on the active scene based on their traits if Ctrl (configurable) is clicked when adding to scene. Save settings to show/hide additional options. Will always exclude party members. |
| `npcMystifierDemystifyAllTokensBasedOnTheSameActor` | world | Boolean | `true` |  |  | **Demystify all tokens of actor** - Check to make all mystification act on all tokens based on the same actor. |
| `npcMystifierAddRandomProperty` | world | String | `"none"` | `none`, `numberPostfix`, `wordPrefix` |  | **Add random property of chosen type to name** - Select a type of random property to add when mystifying tokens that can optionally be kept. |
| `npcMystifierRandomWordPrefixRollTable` | world | String | `""` |  |  | **Add random word from the given roll table** - Adds a random word from the given roll table as a prefix if 'Word prefix' is chosen). |
| `npcMystifierKeepRandomProperty` | world | Boolean | `true` |  |  | **Keep prefix/postfix when mystifying/demystifying.** - Check to keep number postfix/word prefix *in the same format as currently configured in this module* (if any) as a postfix/prefix to the name when mystifying/demystifying tokens. |
| `npcMystifierRandomPropertySkipForUnique` | world | Boolean | `true` |  |  | **Skip random persistent property for unique tokens.** - Check to skip adding a random property when mystifying unique tokens. (I.e. it's kept when you demystify the token.) |
| `npcMystifierIncludeCreaturesOfThisRarityOrGreater` | world | String | `"common"` | `common`, `uncommon`, `rare`, `unique` |  | **Only use trait-based names for creatures of this rarity or greater** - Use trait-based name generation (settings below) only for creatures of this rarity or greater. All creatures are still mystified. |
| `npcMystifierIncludeCreaturesOfThisLevelOrGreater` | world | Number | `-1` |  |  | **Only use trait-based names for creatures of this level or greater** - Use trait-based name generation (settings below) only for creatures of this level or greater. -1 disables. All creatures are still mystified. |
| `npcMystifierIncludeCreaturesOfThisLevelOrGreaterUsingPartyLevel` | world | Boolean | `false` |  |  | **Only use trait-based names for creatures of party level or greater** - Use party level to determine the minimum creature level for trait-based name generation. Overrides manual entry. |
| `npcMystifierPrefix` | world | String | `""` |  |  | **Word or rollable table prefix** - Add text to prefix new name with (infix if a random word property is chosen above), defaults to '' (example: 'Unknown'), if this matches the name of a rollable table a random text result from this table will be used as the prefix instead. This will be added *a... |
| `npcMystifierPostfix` | world | String | `"Workbench Adjectives"` |  |  | **Word or rollable table postfix** - Add text to postfix new name with, defaults to '' (example: 'Creature'), if this matches the name of a rollable table (the default is the included table 'Workbench Adjectives') a random text result from this table will be used as the postfix instead. This will... |
| `npcMystifierUseSize` | world | Boolean | `true` |  |  | **Use actor size** - Check to use the actor's size in the mystified name |
| `npcMystifierUseRarities` | world | Boolean | `false` |  |  | **Use rarity** - Check to use rarities in the mystified name. |
| `npcMystifierUseRaritiesReplacement` | world | String | `""` |  |  | **Replace rarities rarer than Common** - Enter word to replace rarities greater than Common with (e.g. 'Unusual') in this text field. If empty, do not change the displayed rarity. |
| `npcMystifierUseEliteWeak` | world | Boolean | `false` |  |  | **Use elite/weak status** - Check to use elite/weak in the mystified name. |
| `npcMystifierUseCreatureTypesTraits` | world | Boolean | `true` |  |  | **Use creature identification traits** - Check to use creature identification traits (see https://2e.aonprd.com/Rules.aspx?ID=2641) in the mystified name. |
| `npcMystifierUseCreatureTraits` | world | Boolean | `false` |  |  | **Use creature traits.** - Check to use all 'creature traits' as defined in the pf2e system in the mystified name. |
| `npcMystifierUseOtherTraits` | world | Boolean | `false` |  |  | **Use other traits** - Check to use all token traits not already included by any of the above settings in the mystified name. |
| `npcMystifierBlacklist` | world | String | `""` |  |  | **Blocklist traits to never add** - Add words to filter out contents of this comma-separated blocklist from the mystified name. |
| `npcMystifierNoMatch` | world | String | `"..."` |  |  | **No match text** - Text to use when no matching trait is found, so name would be empty. (Empty string here will be set to '...') |
| `npcMystifierModifierKey` | world | String | `"CONTROL"` | `ALWAYS`, `DISABLED`, `ALT`, `CONTROL`, `META` |  | **Key to mystify on drag to scene** - Select to enable setting which key to hold to mystify token as it's dragged out to the active scene. Note that if you choose Alt (not the default) it also hides the token. |
| `npcMystifierDemystifyToOriginalTokenName` | world | Boolean | `false` |  |  | **Restore original token name when demystifying** - When demystifying a token, restore its original name rather than using the actor's prototype token name. |
| `npcMystifierExcludeActorTypes` | world | String | `""` |  |  | **Actor types to exclude from mystification** - Comma-separated list of actor types to exclude from mystification (i.e. one or more of army,character,familiar,hazard,loot,npc,party,vehicle) |
| `npcMystifierIcon` | world | String | `"fa-solid fa-eye-slash"` |  |  | **Mystification Icon** - The Font Awesome icon to use for the mystification toggle. Must be a valid Font Awesome icon class (e.g. `fa-solid fa-eye-slash` or `fa-solid fa-user-secret`). |

## Item Mystification (itemMystificationSettings)

| key | scope | type | default | choices | reload | name / hint |
|---|---|---|---|---|---|---|
| `npcMystifyAllPhysicalMagicalItems` | world | String | `"no"` | `no`, `onScene`, `onZeroHp` | yes | **Mystify alchemical and magical items on npcs, if the PF2e system setting 'NPCs are lootable' is enabled.** - Automatically mystify any non-temporary physical items that are alchemical or magical according to what's selected in the dropdown, if the PF2e system setting 'NPCs are lootable' is enabled. |
| `npcMystifyAllPhysicalMagicalItemsOfThisLevelOrGreaterUsingPartyLevel` | world | Boolean | `false` |  |  | **Use party level as base for per-rarity thresholds** - When checked, shows PL-offset dropdowns (e.g. "PL+3" = party level + 3). When unchecked, shows absolute-level dropdowns (0-20). |


### Per-rarity item thresholds (generated in code, same menu)

Keys: `mystifyThreshold{Common,Uncommon,Rare,Unique}{Pl,Abs}`, e.g. `mystifyThresholdRarePl`, `mystifyThresholdCommonAbs`.
All world, String, default `"999"` (= "not mystified"). Only the `Pl` set is used when
`npcMystifyAllPhysicalMagicalItemsOfThisLevelOrGreaterUsingPartyLevel` is true, otherwise the `Abs` set.

- `...Pl` choices: `"999"`, `"4"`, `"3"`, `"2"`, `"1"`, `"0"`, `"-1"`, `"-2"`, `"-3"`, `"-4"` (offset from party level).
- `...Abs` choices: `"999"`, `"0"` .. `"20"` (absolute item level).

An identified, non-temporary, magical or alchemical physical item (armor, shield, consumable, backpack, book,
equipment, treasure, weapon) on the NPC is mystified when `item.level >= base + threshold`
(base = party level for `Pl`, 0 for `Abs`). Values are strings; pass them as strings to set-setting.

## Reminders (remindersSettings)

| key | scope | type | default | choices | reload | name / hint |
|---|---|---|---|---|---|---|
| `reminderCannotAttack` | world | String | `false` | `no`, `reminder`, `cancelAttack` | yes | **Reminder if attacking with token unable to attack** - Check to show reminder if attacking with a token that cannot attack due to being unconscious/dead/defeated/no hp/etc. |
| `reminderCannotAttackIgnoreDeadEidolon` | world | Boolean | `false` |  | yes | **Eidolons can attack while dead** - Check to allow eidolons that are dead/have no hp to attack without a reminder. |
| `reminderTargeting` | world | String | `"no"` | `no`, `reminder`, `mustTarget` | yes | **Targeting reminder** - Check to show reminder for targeting in combat. |
| `actionsReminderAllow` | world | String | `"none"` | `none`, `all`, `gm`, `players` | yes | **Who gets an actions reminder** - Check to show number of actions reminder as chat message. |
| `reminderBreathWeapon` | world | Boolean | `false` |  | yes | **Recharge reminder (e.g. breath weapons)** - Check to set reminder for use of recharge abilities (e.g. breath weapons). |
| `reminderBreathWeaponHidden` | world | Boolean | `false` |  | yes | **... but hide non-party reminder.** - Check to hide reminder if cast by a non-party member. |
| `heroPointHandler` | world | Boolean | `false` |  | yes | **Enable Hero Point handler.** - Check to enable Hero Point handler feature with an optional keybind to open a dialog that can reset or add Hero Points for all characters, add one Hero Point to a random (or selected) character and, most importantly, start a timer to make the dialog reappear a... |
| `heropointHandlerNotificationChat` | world | Boolean | `true` |  | yes | **... as chat or info message.** - Check for the Hero Point handler to notify as chat, otherwise it will be a temporary info message. |
| `heroPointHandlerStartTimerOnReady` | world | Boolean | `false` |  | yes | **... and automatically start Hero Point Handler.** - Check to automatically start the Hero Point handler timer when the game is ready. |
| `heroPointHandlerDefaultTimeoutMinutes` | world | Number | `60` |  | yes | **... with this many minutes until the Hero Point Handler dialog opens.** - Set the default (and maximum) for how many minutes till the next time the hero point handler opens. |
| `heropointHandlerNotification` | world | Boolean | `false` |  | yes | **... and post notification when a Hero Point is handed out.** - Check to automatically post a notification when the Hero Point handler has handed out a Hero Point. |
| `heropointHandlerRandomization` | world | String | `"random"` | `none`, `random`, `randomPartymemberThatHasNotReceivedAHeropoint` | yes | **... how to select player to get random heropoint.** - How to select player to get random heropoint |

## QoL World (qolWorldSettings)

| key | scope | type | default | choices | reload | name / hint |
|---|---|---|---|---|---|---|
| `npcScaler` | world | Boolean | `false` |  | yes | **Allow scaling NPCs** - Check to allow scaling NPCs |
| `npcRoller` | world | Boolean | `false` |  | yes | **Enable NPC roller utility** - Check to enable the NPC quick roller utility. |
| `castPrivateSpell` | world | Boolean | `false` |  | yes | **Ctrl-click Cast to cast in private.** - Check to enabling ctrl-clicking Cast on a spell to cast it as a whisper to caster and GM. When active, additional settings will appear. |
| `castPrivateSpellAutoRevealIfKnown` | world | Boolean | `true` |  | yes | **... but autoreveal spell if it is known by party.** - Check to autoreveal privately cast spell if any party member knows the spell. |
| `castPrivateSpellAutoRevealOverrideGMRollMode` | world | Boolean | `false` |  | yes | **... and always autoreveal spells as a public message.** - Override the GM's selected roll mode to public. If disabled, the GM's selected roll mode (public/private/blind/self) will be used. |
| `castPrivateSpellAutoRevealPartyMembersThatKnowSpell` | world | Boolean | `false` |  | yes | **... and list the party members that know the autorevealed spell** - Check to, for autorevealed spells, show party members that know the spell in the chat card |
| `castPrivateSpellAlwaysFor` | world | String | `"none"` | `none`, `nonAllies`, `nonPartymembers`, `npcs` | yes | **... but always cast privately for:** - Check to always cast privately for... (Hold Ctrl to *not* cast privately.) |
| `castPrivateSpellWithPublicMessage` | world | Boolean | `false` |  | yes | **Post public message that a spell has been cast.** - If casting privately, this setting also posts a public message that a spell has been cast UNLESS you hold SHIFT as well as CTRL while casting. When active, additional settings will appear. |
| `castPrivateSpellWithPublicMessageShowToGM` | world | Boolean | `false` |  | yes | **... and show the public message to the gm also.** - Show public message to gm also. |
| `castPrivateSpellWithPublicMessageShowTraits` | world | Boolean | `false` |  | yes | **... and show spell traits in the public message.** - Show spell traits in the public message. When active, additional settings will appear. |
| `castPrivateSpellWithPublicMessageTraitsBlocklist` | world | String | `""` |  | yes | **... but exclude these traits from the public message** - Comma-separated list of traits to exclude from the public message (e.g. 'mental, illusion') |
| `playerFeatsPrerequisiteHint` | world | Boolean | `false` |  |  | **Add an asterisk to the name for feats with a prerequisite.** - Client setting to add an asterisk to the name for feats with a prerequisite set. |
| `playerFeatsRarityColour` | world | Boolean | `false` |  |  | **Show feat names in rarity colour on actor sheets.** - Client setting to show feat names in rarity colour on actor sheets. |
| `playerAbcdRarityColour` | world | Boolean | `false` |  |  | **Show ancestry, background, class, and deity names in rarity colour on the character sheet.** - Client setting to show ancestry, background, class, and deity names in rarity colour on the character sheet. |
| `playerCraftingRarityColour` | world | Boolean | `false` |  |  | **Show formula names in rarity colour on actor sheets.** - Client setting to show formula names in rarity colour on actor sheets. |
| `playerSpellsRarityColour` | world | Boolean | `false` |  |  | **Show spell names in rarity colour on actor sheets.** - Client setting to show spell names in rarity colour on actor sheets. |
| `playerSpellsChangeSendToChat` | world | Boolean | `false` |  |  | **Make sending a spell to chat send a link to the spell item rather than the full spell.** - World setting to make sending a spell to chat send a link to the spell item rather than the full spell. |
| `showItemLicenseTags` | world | Boolean | `false` |  |  | **Show license tags on item sheets.** - World setting to show a LICENSE:ORC or LICENSE:OGL tag in the details section of item sheets. |
| `showCharacterOglTag` | world | Boolean | `false` |  |  | **Show OGL tag on character sheets.** - World setting to show a LICENSE:OGL tag on character sheets if the character has any OGL-licensed items. Clicking the tag opens a list of OGL items. |
| `enableGeneralLearnSpell` | world | Boolean | `false` |  |  | **Enable General Learn a Spell** - When any character adds a spell, prompt to use Learn a Spell rules (with skill check, material cost, and spellbook integration for prepared casters). Skips level-1 characters at 0 XP. |
| `learnSpellDcAdjustment` | world | Number | `0` |  |  | **Learn a Spell DC Adjustment** - Adjust the Learn a Spell DC by this amount (bonus if negative, penalty if positive). Applied after rarity adjustments. |
| `allowDebtItems` | world | Boolean | `true` |  |  | **Allow Debt Items** - When enabled, characters who cannot afford the full cost of learning a spell or paying for a spellbook incur a debt item on their character sheet. When disabled, the action is aborted with a chat message if the character cannot afford it. |

## World Automation (automationWorldSettings)

| key | scope | type | default | choices | reload | name / hint |
|---|---|---|---|---|---|---|
| `enableAutomaticMove` | world | String | `"noAutomation"` | `noAutomation`, `reaching0HP`, `reaching0HPCharactersOnly` | yes | **Setting initiative to just before the current combatant.** - Select to enable setting initiative of combatant outside it's own turn to just before the current combatant, normally because the current combatant has killed the selected combatant. Due to rounding several combatants may show the same initiative in the list. |
| `autoRollDamageAllow` | world | String | `"none"` | `none`, `all`, `gm`, `players` | yes | **Who is allowed to set the option to Autoroll damage on a hit.** - Select who is allowed to set the option to Autoroll damage on a hit. When active, additional settings will appear. |
| `experimentalToolbeltSaveIntegration` | world | Boolean | `false` |  | yes | **Experimental: Enable PF2e Toolbelt save integration** - Experimental: Enable integration with PF2e Toolbelt Target Helper for save-spell autoroll damage. (Requires that you have PF2e Toolbelt's Target Helper enabled and have enabled the workbench client setting to autoroll damage for save spells.) |
| `applyPersistentDamage` | world | Boolean | `false` |  | yes | **Automatically apply persistent damage.** - World setting to automatically apply persistent damage. |
| `applyPersistentDamageRecoveryRoll` | world | Boolean | `false` |  | yes | **... and automatically roll recovery after that.** - ... and automatically roll recovery after that. Requires the setting above to be enabled. |
| `applyPersistentHealing` | world | Boolean | `false` |  | yes | **Automatically apply persistent healing rolled by the system.** - World setting to automatically apply persistent healing rolled by the system. |
| `handleDyingRecoveryRollAllow` | world | String | `"none"` | `none`, `all`, `gm`, `players` | yes | **Who is allowed to set the option to automatically handle dying recovery roll results after clicking recovery button.** - Select who is allowed to set the option to automatically handle dying recovery roll results after the owner has clicked the recovery button the character sheet. When active, additional settings will appear. |
| `autoReduceStunned` | world | Boolean | `false` |  | yes | **Automatically reduce stunned on turn start** - Client setting to automatically reduce Stunned on turn start. |
| `giveUnconsciousIfDyingRemovedAt0HP` | world | Boolean | `false` |  | yes | **Automatically give unconscious if Dying removed at 0 HP.** - Setting to automatically give unconscious if Dying removed while at 0 HP. |
| `autoRemoveUnconsciousAtGreaterThanZeroHP` | world | Boolean | `false` |  | yes | **Automatically remove unconscious if healed to greater than 0 HP.** - Setting to automatically remove unconscious if healed to greater than 0 HP. |
| `giveWoundedWhenDyingRemoved` | world | Boolean | `false` |  | yes | **Automatically give Wounded when Dying is removed.** - Setting to automatically give Wounded condition when Dying condition is removed. |
| `autoGainDyingAtZeroHP` | world | String | `"no"` | `no`, `addOne`, `addWoundedLevel`, `addOneForCharacters`, `addWoundedLevelForCharacters` | yes | **Automatically increase Dying at 0 HP.** - Setting to automatically increase Dying at 0 HP. When active, additional settings will appear. |
| `nonLethalIsNotLethal` | world | String | `"no"` | `no`, `unconscious`, `unconsciousForCharacters` | yes | **... depending on if last damage was nonlethal.** - If the last damage you take is nonlethal, you don't become dying. Instead, you are unconscious with 0 HP. Requires the setting above to be enabled. |
| `autoGainDyingAtZeroHPIfCriticallyHitOneMore` | world | String | `"no"` | `no`, `add`, `addForCharacters` |  | **... and add one more dying if critically damaged by an enemy.** - If critically hit by a targeted damaging attack from an enemy actor, add one more level of Dying. Uses 'wounded' settings from the dropdown above this. Requires the setting above to be enabled. |
| `autoGainDyingIfTakingDamageWhenAlreadyDying` | world | String | `"no"` | `no`, `add`, `addForCharacters` |  | **... and add additional dying level(s) if taking damage when dying.** - If taking damage while already Dying, add one more Dying (or possibly two if extra dying on critical hit is enabled). Uses 'wounded' settings from the dropdown above this. Requires the setting above to be enabled. |
| `autoGainDyingIgnoresTargeting` | world | Boolean | `false` |  | yes | **... whether or not damage was targeted at selected token.** - Enable to apply the above settings whether or not the target matches the selected token. (Mostly useful if not using targeting/automation.) |
| `autoRemoveDyingAtGreaterThanZeroHP` | world | String | `"no"` | `no`, `remove`, `removeForCharacters` | yes | **Automatically remove Dying when healed to above 0 HP.** - Setting to automatically remove Dying when healed to above 0 HP. |
| `dropHeldItemsOnBecomingUnconscious` | world | Boolean | `false` |  | yes | **Characters automatically drop held items on becoming unconscious.** - Characters automatically drop held items on becoming unconscious (except shields, that become worn instead of held). |
| `sheatheHeldItemsAfterEncounter` | world | Boolean | `false` |  | yes | **Characters automatically sheathe held weapons after encounters.** - Characters automatically sheathe held weapons after encounters. When active, additional settings will appear. |
| `sheatheHeldItemsAfterEncounterTypes` | world | String | `"weapon"` |  | yes | **... but only for these item types** - Comma-separated list of item types to sheathe after encounters (e.g. 'armor,backpack,book,consumable,equipment,shield,treasure,weapon') |

## Client Automation (automationClientSettings)

| key | scope | type | default | choices | reload | name / hint |
|---|---|---|---|---|---|---|
| `autoRollDamageForStrike` | client | Boolean | `false` |  | yes | **Autoroll damage for strikes that hit.** - Client setting to autoroll damage for strikes that hit. Note that critical hits roll critical damage. |
| `autoRollDamageForSpellAttack` | client | Boolean | `false` |  | yes | **Autoroll damage for spell attacks that hit.** - Client setting to autoroll damage for spell attacks that hit. Note that critical hits always roll normal damage. |
| `autoRollDamageForSpellWhenNotAnAttack` | client | String | `"no"` | `no`, `anySpell`, `saveSpell`, `nonSaveSpell` | yes | **Autoroll damage for cast spells that are not attacks.** - Client setting to autoroll normal damage for *non-attack* spells when they are cast. If the message includes save results it'll autoroll if it's a failure, and for basic saves if it's a success. For attacks it'll autoroll if it's a success. If it's both an att... |
| `autoRollDamageNotifyOnSpellCardNotFound` | client | Boolean | `true` |  |  | **Notify when a spell attack is rolled and no spell card was found.** - Client setting to notify when a spell attack is rolled and no spell card was found to roll damage for. |
| `handleDyingRecoveryRoll` | client | Boolean | `false` |  | yes | **Automatically handle dying recovery roll results after clicking recovery button.** - Client setting to automatically handle dying recovery roll results after clicking the recovery button. |
| `decreaseFrightenedConditionEachTurn` | client | Boolean | `false` |  | yes | **Automatically decrease the frightened condition each turn.** - Client setting to automatically decrease the frightened condition each turn for characters, npcs and familiars. |
| `selectCurrentCombatantOnTurnStart` | client | Boolean | `false` |  | yes | **Automatically select the current combatant on turn start** - Client setting to automatically select the current combatant's token on the start of its turn. |
| `clearCombatantTargetsOnTurnEnd` | client | Boolean | `false` |  | yes | **Automatically clear combatant's targets on turn end** - Client setting to automatically clear the current combatant's targets at the end of its turn. |
| `rememberAndReaddCombatantTargets` | client | Boolean | `false` |  | yes | **Remember combatant's targets and restore them on next turn start** - Client setting to remember the current combatant's targets and automatically re-add them at the start of its next turn. |

## House Rules (houseRulesSettings)

| key | scope | type | default | choices | reload | name / hint |
|---|---|---|---|---|---|---|
| `heroPointRules` | world | String | `"no"` | `no`, `keeleysHeroPointRule`, `useHighestHeroPointRoll`, `heroicRerolls` | yes | **Variant Hero Point house rules** - Keeley's Hero Point Rule, Use Highest Roll, Heroic Rerolls, or, of course, the normal Use Last Roll. |
| `legacyVariantRuleAncestryParagon` | world | Boolean | `false` |  |  | **Adds Ancestry Paragon feat slots. Refresh (f5) after changing.** - Requires the system setting 'Campaign Feats' to be enabled. Adds a Campaign Feats section for Ancestry Paragon but does *not* automatically migrate feats from the previous section or Bonus Feats. |
| `legacyVariantRuleDualClass` | world | Boolean | `false` |  |  | **Adds Dual Class feat slots. Refresh (f5) after changing.** - Requires the system setting 'Campaign Feats' to be enabled. Adds a Campaign Feats section for Dual Class but does *not* automatically migrate feats from the previous section or Bonus Feats, you also need to use the Dual Class macro to create the class for the ... |
| `housepatcher` | world | String | `""` |  |  | **(REALLY EXPERIMENTAL) Housepatcher (patches in house rules). Requires refresh (f5) after changing.** - (REALLY EXPERIMENTAL) Enter a json array to patch system compendiums. See housepatcher.md on the github for documentation. |
| `learnSpellDestroyScroll` | world | String | `"onUse"` | `onSuccess`, `onUse`, `no` |  | **Destroy Scroll on Learn** - When learning a spell from a scroll, destroy the scroll. 'On use' destroys the scroll regardless of success, 'On success' only destroys on a successful Learn a Spell check. |

## Canvas Features (canvasFeaturesSettings)

| key | scope | type | default | choices | reload | name / hint |
|---|---|---|---|---|---|---|
| `canvasPointer` | world | Boolean | `false` |  |  | **Enable canvas pointer** - When enabled, holding the canvas pointer key over the canvas shows a large Font Awesome icon instead of the normal cursor. |
| `canvasPointerIcon` | world | String | `"fa-regular fa-hand-point-down"` |  |  | **Canvas pointer icon class** - The Font Awesome icon class(es) to display when the canvas pointer is active (e.g. fa-regular fa-hand-point-down, fa-solid fa-arrow-pointer). |
| `canvasPointerBroadcastInterval` | world | Number | `10` |  |  | **Canvas pointer broadcast interval (ms)** - How often (in milliseconds) to broadcast the pointer position to other clients. Lower values mean smoother movement but more network traffic. Default: 10. |
| `canvasPointerPingMode` | world | String | `"none"` | `none`, `visual`, `sound`, `visualAndSound` |  | **Ping mode** - What happens when you click while the pointer is active. When active, additional settings will appear. |
| `canvasPointerPingSound` | world | String | `""` |  |  | **Ping sound file** - The audio file to play when pinging. Leave empty to only show the visual ping. |
| `canvasPointerPingVolume` | client | Number | `0.2` |  |  | **Ping sound volume** - Volume for the ping sound (0 to 1). Default: 0.2. |
| `tokenAnimation` | world | Boolean | `false` |  | yes | **Enable to alter token movement animation.** - Enable to alter token movement animation. This may cause problems with the module Multilevel Tokens. |
| `tokenAnimationSpeed` | world | Number | `6` |  | yes | **Change to alter token movement animation speed.** - Change to alter token movement animation speed (default is 6). |
| `customPauseImage` | world | String | `""` |  |  | **Custom image to use for the pause image.** - Custom image to use for the pause image. Leave empty to use the default clockwork icon. |
| `customPauseText` | world | String | `""` |  |  | **Custom text to use for the pause text.** - Custom text to use for the pause text. Leave empty to use the default 'Game Paused'. |
| `pauseImageNoSpin` | world | Boolean | `false` |  |  | **Stop pause image from spinning** - Stop the pause image from spinning. |

## Settings shown directly in Configure Settings (not in a submenu)

| key | scope | type | default | choices | what it does |
|---|---|---|---|---|---|
| `autoCollapseItemChatCardContent` | client | String | `"noCollapse"` | `noCollapse`, `collapsedDefault`, `nonCollapsedDefault` | Collapse item chat cards (spells, feats, items). |
| `autoCollapseItemActionChatCardContent` | client | String | `"noCollapse"` | same | Same for action cards. |
| `autoCollapseItemAttackChatCardContent` | client | String | `"noCollapse"` | same | Same for attack cards. |
| `autoCollapseItemChatCardMoveEffectLinks` | client | Boolean | `false` | | Move effect links when collapsing. |
| `autoExpandDamageRolls` | client | String | `"collapsedDefault"` | `collapsedAll`, `expandedAll`, `expandedNew`, `expandedNewest` | Expand dice breakdown on damage cards. |
| `basicActionMacroShowBestBonus` | world | Boolean | `true` | | BAM: glow on the best party member's button. |
| `bamShowUnusable` | client | Boolean | `false` | | BAM: show actions the actor cannot use (trained-only). |
| `bamTabview` | client | Boolean | `true` | | BAM: tabbed view instead of a list. |
| `rkBreakdown` | world | String | `"all"` | `all`, `extra`, `none` | Recall Knowledge macro result breakdown. |
| `logLevel` | client | Number | `2` | `0` trace .. `5` off | Module console logging. |
| `workbenchVersion` | world | String | `"3.34.0"` | | Internal bookkeeping. Never change it. |
