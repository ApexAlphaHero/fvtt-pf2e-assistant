# MATT recipes for this pf2e world

These are payloads for the generic tools. Replace every `<...>`. Generate each action `id` as 16 random `[A-Za-z0-9]` characters.
After writing, re-read with `get-document-raw` and tell the GM which values to check in the Triggers tab.

## 1. Hidden hazard tile (spotted / sprung branches)

The tile fires once per player token on enter. A roll step (see below) sends each token to the landing `spotted` or the landing `sprung`. Everything outside the roll step uses only MATT 14.01 actions.

```json
create-document {
  "documentName": "Tile", "parent": "Scene.<sid>",
  "reason": "Create the trip-wire trap tile",
  "data": {
    "x": 1400, "y": 900, "width": 200, "height": 100, "hidden": true,
    "flags": {"monks-active-tiles": {
      "active": true, "trigger": ["enter"], "chance": 100,
      "restriction": "player", "controlled": "all",
      "record": true, "pertoken": true, "vision": true,
      "allowpaused": false, "usealpha": false, "pointer": false,
      "minrequired": null, "cooldown": null, "files": [], "fileindex": 0,
      "actions": [
        "<roll step: one or two actions that end by jumping to 'spotted' or 'sprung'>",
        {"id":"<id3>","action":"anchor","data":{"tag":"spotted","stop":true}},
        {"id":"<id4>","action":"movement","data":{"snap":true}},
        {"id":"<id5>","action":"chatmessage","data":{"flavor":"","text":"{{token.name}} notices a trip wire.",
          "entity":{"id":"token","name":"Triggering Token"},"incharacter":false,"chatbubble":"false","showto":"everyone"}},
        {"id":"<id6>","action":"activate","data":{"entity":{"id":"tile","name":"This Tile"},"collection":"tiles","activate":"deactivate"}},
        {"id":"<id7>","action":"anchor","data":{"tag":"sprung","stop":true}},
        {"id":"<id8>","action":"chatmessage","data":{"flavor":"Falling Crates",
          "text":"<p>@Check[reflex|dc:20|basic]</p><p>@Damage[(2d10+10)[bludgeoning]|options:area-damage]</p>",
          "entity":{"id":"previous","name":"Current Tokens"},"incharacter":false,"chatbubble":"false","showto":"everyone"}},
        {"id":"<id9>","action":"activate","data":{"entity":{"id":"tile","name":"This Tile"},"collection":"tiles","activate":"deactivate"}}
      ]}}
  }
}
```

**The roll step.** MATT has no roll-a-check action of its own. Use one of these:
- **Monk's TokenBar Request Roll, plus its result-redirect action** (check that TokenBar is active with `list-modules`). These actions are registered by TokenBar, not MATT, so their `data` keys are not documented here. Get them from `describe-actions` (SKILL.md), from an existing tile that uses them, or ask the GM to add them in the UI and then read them. Never guess the keys.
- **A world macro the GM already has** (see the variant below).
- **No automation:** drop the roll step. Put a `chatmessage` with `@Check[perception|dc:<DC>|traits:secret]` at the top, and let the GM jump manually with the `@Tile[... landing:sprung]` link from recipe 4.

Notes:
- **Hazard DC:** read the hazard with `get-actor` and use its Stealth DC (Stealth modifier + 10).
- **Chat card text:** copy it from the hazard action item's `system.description.value` (`get-document-raw` with `path:"system.description.value"`). pf2e inline `@Check`, `@Damage` and `@UUID` work in Chat Message text.
- **Stop Token Movement:** here it sits in the `spotted` thread. It only has an effect for `enter`/`exit` triggers. On `sprung` the token keeps walking.
- **Minimum proficiency:** to require it before the roll step, put a `{"action":"attribute","data":{"entity":{"id":"token"},"collection":"tokens","attribute":"actor.system.perception.rank","value":">= 1"}}` filter at the top. Follow it with `{"action":"exists","data":{"entity":{"id":"previous"},"collection":"tokens","count":"> 0","none":"sprung"}}`.
- **Re-arm for testing:** `update-document` with `{"flags.monks-active-tiles.active":true,"flags.monks-active-tiles.-=history":null}`.

## 2. Door that fires a tile

Read the wall UUIDs with `list-placeables {"type":"walls","scene":"<sid>"}`. Then:

```json
update-document {"uuid":"Scene.<sid>.Wall.<wid>","reason":"Opening the vault door triggers the alarm tile",
 "changes":{"flags.monks-active-tiles.entity":{"id":"Scene.<sid>.Tile.<tid>","name":"Alarm"},
            "flags.monks-active-tiles.open":true}}
```

Requirements and options:
- The setting `allow-door` must be on.
- It fires only when someone clicks the door icon on the canvas. Opening the door through `update-document` does not fire it.
- Inside the tile, `_dooropen` / `_doorclose` landings can split the behavior by door change. Put them before any general `_door` landing.
- Clicking the door while it is locked also fires the tile with change `checklock` (`_doorchecklock`), even if the `checklock` flag is off. Add a `_doorchecklock` landing with `stop` if the tile should ignore that.
- `{"id":"within"}` instead fires every active tile under the wall that has `door` in its `trigger` and a non-empty action list.

## 3. Region behavior that fires a tile

```json
create-document {"documentName":"RegionBehavior","parent":"Scene.<sid>.Region.<rid>",
 "reason":"Fire the trap tile when a token enters the region",
 "data":{"name":"Trigger Tile","type":"monks-active-tiles.triggerTile",
         "system":{"events":["tokenEnter"],"uuid":"Scene.<sid>.Tile.<tid>","usetiletrigger":true}}}
```

With `usetiletrigger`, the tile sees method `enter` (so `_enter` landings work). The tokens passed are the triggering client's **controlled** tokens. The tile must be `active`.

## 4. A clickable link that fires a tile

Put this in a journal page's HTML (`text.content` of a `JournalEntryPage`, via `update-document` or `create-document`):

```html
<p>@Tile[Scene.<sid>.Tile.<tid> landing:sprung active:true]{Spring the trap}</p>
```

When the GM clicks it, the tile runs with method `trigger` and the GM's controlled tokens, starting after the landing `sprung`. The landing name must not contain spaces.

The link only fires from a journal page or an item sheet. Posted in chat, it renders but does nothing. This is the closest you can get to "trigger the tile for me": you cannot fire tiles yourself.

## 5. Count uses with a variable

Track "the lever has been pulled N times":
1. A click tile runs `{"action":"setvariable","data":{"entity":{"id":"tile"},"name":"Pulls","value":"+ 1"}}`. A missing variable starts at 0.
2. Then `{"action":"checkvariable","data":{"entity":{"id":"tile"},"type":"all","name":"Pulls","value":">= 3","fail":""}}`. A blank `fail` stops the thread until the third pull.
3. Then the payoff actions.

To reset it, `update-document` with `{"flags.monks-active-tiles.variables.Pulls":0}`.
