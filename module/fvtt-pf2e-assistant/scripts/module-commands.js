// Fixed, reviewed commands Claude may run through other modules' APIs.
//
// Each entry: MODULE_COMMANDS[moduleId][command] = {
//   description: string,          // shown to Claude by list-module-commands
//   args: { name: "description" } // documented arguments
//   changes: boolean,             // true: the GM must approve before it runs
//   run: async (args) => result,  // must return JSON-serialisable data
// }
// Commands are added alongside each module's skill, after reading that
// module's source; nothing here may evaluate arbitrary code.
// Generated from source-checked proposals (one writer + one checker agent per
// module, against the installed release tag), then reviewed by hand.

const { Actor, Item, TokenDocument } = foundry.documents;

export const MODULE_COMMANDS = {
  // ---- LocknKey (Tag v5.1.3 (commit c3dbe3d66a7b5f2749e7cd714363e19c8c92df4c). This mat)
  "LocknKey": {
    // With the generic tools, creating a key and linking it to a lock takes a create-document plus a read-modify-write update-document on the lock's ID string: two approvals, and the append could go wrong. This command does both in one approved step and makes non-door locks lockable through the module's own LnKFlags.makeLockable, which respects startasLocked. It uses only LnKFlags.makeLockable, isLockab
    "create-key": {
      description: "Create a Lock & Key key item and link it to a lock (door Wall, pf2e loot or Item Piles Token, Tile, or pf2e backpack Item) by adding the same ID to both IDKeysFlag values. Non-door locks are made lockable (initial state per the startasLocked setting).",
      args: {
        lock: "UUID of the lock: Scene.<sid>.Wall.<id> (door), Scene.<sid>.Token.<id> (pf2e loot actor or Item Piles pile/container/vault), Scene.<sid>.Tile.<id>, or a backpack Item UUID",
        name: "optional key item name (default 'Key', max 128 chars)",
        keyId: "optional key ID, 1-64 chars, no ';' or '&' (default random)",
        actor: "optional Actor UUID; the key is created in that actor's inventory instead of the world Items directory",
        folder: "optional Item Folder id for a world key item",
        removeOnUse: "optional boolean; key is consumed when used"
      },
      changes: true,
      run: async (args) => {
        const MOD = "LocknKey";
        const mod = game.modules.get(MOD);
        const api = mod?.api;
        if (!mod?.active || typeof api?.LnKFlags?.makeLockable !== "function") throw new Error("Lock & Key is not active or its API is missing");
        if (typeof args?.lock !== "string" || !args.lock) throw new Error("lock (UUID) is required");
        const lock = await fromUuid(args.lock);
        if (!lock) throw new Error(`No document found for lock UUID ${args.lock}`);
        const dn = lock.documentName;
        if (dn === "Wall") {
          if (!(lock.door > 0)) throw new Error("That wall is not a door");
        } else if (dn === "Token") {
          if (!lock.actor) throw new Error("That token has no actor");
          const IP = "item-piles";
          const ipTypes = ["pile", "container", "vault"];
          const ipOn = !!game.modules.get(IP)?.active;
          const isIP = (d) => !!(d?.flags?.[IP]?.data?.enabled && ipTypes.includes(d.flags[IP].data.type));
          const ok = lock.actor.type === "loot" || (ipOn && (isIP(lock) || isIP(lock.actor)));
          if (!ok) throw new Error("Lock & Key only treats pf2e loot-actor tokens and Item Piles (pile/container/vault) tokens as token locks");
        } else if (dn === "Tile") {
          if (!game.settings.get(MOD, "allowTileLocking")) throw new Error("Tile locking is disabled (setting allowTileLocking)");
        } else if (dn === "Item") {
          if (lock.type !== "backpack") throw new Error("Only pf2e backpack (container) items can be locks");
        } else {
          throw new Error(`Unsupported lock document type ${dn}`);
        }
        let keyId = args.keyId;
        if (keyId === undefined || keyId === null || keyId === "") {
          keyId = foundry.utils.randomID(16);
        } else if (typeof keyId !== "string" || keyId.length > 64 || /[;&]/.test(keyId) || !keyId.trim()) {
          throw new Error("keyId must be a non-empty string of at most 64 characters without ';' or '&'");
        }
        const name = args.name ?? "Key";
        if (typeof name !== "string" || !name.trim() || name.length > 128) throw new Error("name must be a non-empty string (max 128 chars)");
        if (args.removeOnUse !== undefined && typeof args.removeOnUse !== "boolean") throw new Error("removeOnUse must be a boolean");
        let parent = null;
        if (args.actor !== undefined && args.actor !== null && args.actor !== "") {
          if (typeof args.actor !== "string") throw new Error("actor must be an Actor UUID");
          parent = await fromUuid(args.actor);
          if (!parent || parent.documentName !== "Actor") throw new Error(`No Actor found for ${args.actor}`);
        }
        let folder = null;
        if (args.folder !== undefined && args.folder !== null && args.folder !== "") {
          if (parent) throw new Error("folder only applies to world key items (omit actor)");
          const f = game.folders.get(String(args.folder));
          if (!f || f.type !== "Item") throw new Error(`No Item folder with id ${args.folder}`);
          folder = f.id;
        }
        const wanted = game.settings.get(MOD, "KeyItemtype");
        const types = Item.TYPES ?? game.items.documentClass.TYPES;
        const type = types.includes(wanted) ? wanted : "equipment";
        const img = game.settings.get(MOD, "defaultKeyImage") || "icons/sundries/misc/key-steel.webp";
        const data = { name: name.trim(), type, img, flags: { [MOD]: { IDKeysFlag: keyId, RemoveKeyonUseFlag: Boolean(args.removeOnUse) } } };
        if (folder) data.folder = folder;
        const key = await Item.create(data, parent ? { parent } : {});
        if (!key) throw new Error("Key item creation failed");
        const ids = String(lock.getFlag(MOD, "IDKeysFlag") ?? "").split(";").filter(s => s.length);
        if (!ids.includes(keyId)) ids.push(keyId);
        await lock.setFlag(MOD, "IDKeysFlag", ids.join(";"));
        if (dn !== "Wall") await api.LnKFlags.makeLockable(lock);
        return { keyUuid: key.uuid, keyName: key.name, keyId, lockUuid: lock.uuid, lockIDKeys: ids.join(";"), lockable: api.LnKFlags.isLockable(lock), locked: dn === "Wall" ? lock.ds === 2 : api.LnKFlags.isLocked(lock) };
      }
    },
    // None of the generic tools can open a UI window on a player's client. api.openTIWindowfor(pUserID, pInventoryOwner) exists in v5.1.3. On the GM client it emits the module's TIWindowRequest socket call, so the player can take items from a chest, loot pile or defeated NPC without a roll, the way MATT's Loot inventory action does. The option argument is omitted because the v5.1.3 wrapper discards it. 
    "offer-loot": {
      description: "Open Lock & Key's take-inventory (loot) window on a connected player's screen for the items of a token, without any roll (the API call MATT's 'Loot inventory' action uses). Lists only PickPocketItemTypes items, and only the contents of a container named 'Loot' if the token has one.",
      args: {
        user: "id or exact name of the connected user who gets the window",
        token: "Token UUID (Scene.<sid>.Token.<tid>) whose inventory is offered"
      },
      changes: true,
      run: async (args) => {
        const MOD = "LocknKey";
        const mod = game.modules.get(MOD);
        const api = mod?.api;
        if (!mod?.active || typeof api?.openTIWindowfor !== "function") throw new Error("Lock & Key is not active or openTIWindowfor is missing");
        if (typeof args?.user !== "string" || !args.user) throw new Error("user (id or name) is required");
        if (typeof args?.token !== "string" || !args.token) throw new Error("token (UUID) is required");
        const user = game.users.get(args.user) ?? game.users.getName(args.user);
        if (!user) throw new Error(`No user ${args.user}`);
        if (!user.active) throw new Error(`User ${user.name} is not connected`);
        const token = await fromUuid(args.token);
        if (!token || token.documentName !== "Token") throw new Error(`No Token found for ${args.token}`);
        if (!token.actor) throw new Error("That token has no actor/inventory");
        const scene = token.parent;
        if (!scene || scene.documentName !== "Scene") throw new Error("Token must be placed on a scene");
        if (!user.isGM) {
          const ownsToken = scene.tokens.some(t => t.id !== token.id && t.actor?.testUserPermission(user, "OWNER"));
          if (!ownsToken && !user.character) throw new Error(`${user.name} owns no token on that scene and has no assigned character, so the loot window would have no taker`);
        }
        await api.openTIWindowfor(user.id, token);
        return { userId: user.id, userName: user.name, token: token.uuid, tokenName: token.name, playerViewingScene: user.viewedScene === scene.id };
      }
    },
  },
  // ---- item-piles (Tag 3.3.4 (commit 85ab971406623fb1c5d01eb1f093fe4855ede6e4) of https:/)
  "item-piles": {
    // The generic tools return only sparse stored flags. This returns the effective config with defaults merged in, the items left after Item Piles' item filters, and pf2e coin totals in one safe read.
    "pile-summary": { description: "Read an Item Piles pile/merchant/container/vault: merged config (defaults applied), items and currencies.", args: { target: "UUID of the pile Token (Scene.x.Token.y) or Actor" }, changes: false, run: async (args) => { const IP = game.itempiles?.API; if (!IP) throw new Error("Item Piles API not available (module inactive?)"); if (typeof args?.target !== "string" || !args.target) throw new Error("target must be a Token or Actor UUID"); const doc = await fromUuid(args.target); if (!doc || !(doc.documentName === "Token" || doc.documentName === "Actor")) throw new Error(`target ${args.target} is not a Token or Actor`); const cfg = IP.getActorFlagData(doc); const keys = ["enabled","type","distance","deleteWhenEmpty","canStackItems","closed","locked","shareItemsEnabled","shareCurrenciesEnabled","takeAllEnabled","splitAllEnabled","activePlayers","infiniteQuantity","infiniteCurrencies","purchaseOnly","hideNewItems","displayQuantity","buyPriceModifier","sellPriceModifier","openTimes","cols","rows","restrictVaultAccess","vaultExpansion"]; const config = Object.fromEntries(keys.map(k => [k, cfg[k]])); config.hasMacro = !!cfg.macro; config.populateTables = (cfg.tablesForPopulate ?? []).length; const all = IP.getActorItems(doc); const items = all.slice(0, 100).map(i => { const f = i.flags?.["item-piles"]?.item ?? {}; return { id: i.id, name: i.name, type: i.type, quantity: IP.getItemQuantity(i), hidden: !!f.hidden, notForSale: !!f.notForSale }; }); const currencies = IP.getActorCurrencies(doc).map(c => ({ name: c.name, abbreviation: c.abbreviation, quantity: c.quantity })); return { uuid: doc.uuid, name: doc.name, isPile: !!IP.isValidItemPile(doc), config, itemCount: all.length, items, currencies }; } },
    // The module's conversion updates the token and, for linked tokens, the actor together, and applies the pile image, name and scale. Raw flag writes cannot do that.
    "turn-into-pile": { description: "Turn a placed token into an Item Piles pile (sets flags, token art and name like the module does; Default Item Pile settings are merged in).", args: { token: "UUID of the Token (Scene.x.Token.y)", type: "pile | container | merchant | vault (default pile)" }, changes: true, run: async (args) => { const IP = game.itempiles?.API; if (!IP) throw new Error("Item Piles API not available"); if (typeof args?.token !== "string") throw new Error("token must be a Token UUID"); const tok = await fromUuid(args.token); if (tok?.documentName !== "Token" || !tok.parent) throw new Error(`${args.token} is not a placed Token`); const type = args.type ?? "pile"; if (!["pile","container","merchant","vault"].includes(type)) throw new Error("type must be pile, container, merchant or vault"); if (IP.isValidItemPile(tok)) throw new Error("Token is already an item pile; use update-pile"); const res = await IP.turnTokensIntoItemPiles(tok, { pileSettings: { type } }); if (res === false) throw new Error("Item Piles refused the conversion (a hook cancelled it)"); return { uuids: res, type }; } },
    // The reverse of turn-into-pile, through the module's handler. It updates the linked actor and the token together and fires Item Piles' revert hooks.
    "revert-pile": { description: "Revert an Item Piles token back to a normal token (enabled=false; other settings, image and name kept).", args: { token: "UUID of the Token (Scene.x.Token.y)" }, changes: true, run: async (args) => { const IP = game.itempiles?.API; if (!IP) throw new Error("Item Piles API not available"); if (typeof args?.token !== "string") throw new Error("token must be a Token UUID"); const tok = await fromUuid(args.token); if (tok?.documentName !== "Token" || !tok.parent) throw new Error(`${args.token} is not a placed Token`); if (!IP.isValidItemPile(tok)) throw new Error("Token is not an item pile"); const res = await IP.revertTokensFromItemPiles(tok); if (res === false) throw new Error("Item Piles refused the revert (a hook cancelled it)"); return { uuids: res }; } },
    // update-document writes raw flags only. updateItemPile merges onto the current config, strips default values, writes the token, delta, actor and prototype copies, and recomputes token art and name. The whitelist keeps macro, currency override and access-list keys out.
    "update-pile": { description: "Change whitelisted scalar settings of an item pile through Item Piles' updateItemPile (syncs token, delta, actor and prototype and refreshes token art).", args: { target: "UUID of the pile Token or Actor", changes: "object of pile keys, e.g. {sellPriceModifier: 0.25, purchaseOnly: true}" }, changes: true, run: async (args) => { const IP = game.itempiles?.API; if (!IP) throw new Error("Item Piles API not available"); if (typeof args?.target !== "string") throw new Error("target must be a Token or Actor UUID"); const doc = await fromUuid(args.target); if (!doc || !(doc.documentName === "Token" || doc.documentName === "Actor")) throw new Error(`target ${args.target} is not a Token or Actor`); const ch = args.changes; if (!ch || typeof ch !== "object" || Array.isArray(ch) || !Object.keys(ch).length) throw new Error("changes must be a non-empty object"); const bools = ["enabled","canInspectItems","displayItemTypes","displayOne","showItemName","overrideSingleItemScale","shareItemsEnabled","shareCurrenciesEnabled","takeAllEnabled","splitAllEnabled","activePlayers","infiniteQuantity","infiniteCurrencies","purchaseOnly","hideNewItems","hideItemsWithZeroCost","keepZeroQuantity","onlyAcceptBasePrice","hideTokenWhenClosed","refreshItemsOnOpen","logMerchantActivity","restrictVaultAccess","vaultExpansion","logVaultActions"]; const nums = { distance: 0, singleItemScale: 0.01, buyPriceModifier: 0, sellPriceModifier: 0, cols: 1, rows: 1, baseExpansionCols: 0, baseExpansionRows: 0 }; const enums = { type: ["pile","container","merchant","vault"], canStackItems: ["yes","no","alwaysyes","alwaysno"], displayQuantity: ["yes","no","alwaysyes","alwaysno"], deleteWhenEmpty: ["default", true, false], vaultLogType: ["user_actor","user","actor"] }; const strs = { description: 5000, merchantImage: 500 }; const hm = (o) => o && typeof o === "object" && Number.isInteger(o.hour) && o.hour >= 0 && o.hour <= 23 && Number.isInteger(o.minute) && o.minute >= 0 && o.minute <= 59; for (const [k, v] of Object.entries(ch)) { if (bools.includes(k)) { if (typeof v !== "boolean") throw new Error(`${k} must be boolean`); } else if (k in nums) { if (typeof v !== "number" || !Number.isFinite(v) || v < nums[k]) throw new Error(`${k} must be a number >= ${nums[k]}`); } else if (k in enums) { if (!enums[k].includes(v)) throw new Error(`${k} must be one of ${enums[k].join(", ")}`); } else if (k in strs) { if (typeof v !== "string" || v.length > strs[k]) throw new Error(`${k} must be a string up to ${strs[k]} chars`); } else if (k === "openTimes") { if (!v || typeof v !== "object" || typeof v.enabled !== "boolean" || !["open","closed","auto"].includes(v.status) || !hm(v.open) || !hm(v.close)) throw new Error("openTimes must be {enabled:boolean, status:'open'|'closed'|'auto', open:{hour,minute}, close:{hour,minute}}"); } else { throw new Error(`Key ${k} is not allowed here (use container-state for closed/locked; macro, overrides, price groups and vault access are UI-only)`); } } const cfg = IP.getActorFlagData(doc); if (cfg.macro) throw new Error("This pile has a macro configured that Item Piles would run; change it in the Item Piles config window instead"); const r = await IP.updateItemPile(doc, ch); if (r === false) throw new Error("Item Piles refused the update (a hook cancelled it)"); return { uuid: doc.uuid, updated: Object.keys(ch) }; } },
    // Setting closed or locked by raw flag skips the container image swap, the open and close sounds, and Item Piles' preOpen/preLock and open/lock hooks that other modules listen to.
    "container-state": { description: "Open, close, lock or unlock an Item Piles container (updates image, plays its sound, fires hooks).", args: { target: "UUID of the container Token or Actor", state: "open | close | lock | unlock" }, changes: true, run: async (args) => { const IP = game.itempiles?.API; if (!IP) throw new Error("Item Piles API not available"); if (typeof args?.target !== "string") throw new Error("target must be a Token or Actor UUID"); const doc = await fromUuid(args.target); if (!doc || !(doc.documentName === "Token" || doc.documentName === "Actor")) throw new Error(`target ${args.target} is not a Token or Actor`); const fn = { open: "openItemPile", close: "closeItemPile", lock: "lockItemPile", unlock: "unlockItemPile" }[args.state]; if (!fn) throw new Error("state must be open, close, lock or unlock"); if (!IP.isItemPileContainer(doc)) throw new Error("Target is not an Item Piles container"); if (IP.getActorFlagData(doc).macro) throw new Error("This container has a macro configured that Item Piles would run; use the Item Piles window instead"); const r = await IP[fn](doc); if (r === false) throw new Error("Item Piles refused the change (a hook cancelled it)"); return { uuid: doc.uuid, closed: !!IP.isItemPileClosed(doc), locked: !!IP.isItemPileLocked(doc) }; } },
    // add-from-compendium creates new embedded items. addItems merges them into existing stacks using Item Piles' similarity rules, checks vault grid space, and writes to the token's synthetic actor for unlinked piles.
    "add-items": { description: "Add items (by Item UUID, world or compendium) to an item pile/merchant/vault, stacking with similar items and checking vault space.", args: { target: "UUID of the pile Token or Actor", uuids: "array of Item UUIDs (max 20)", quantity: "optional integer quantity per item (default: the item's own quantity)" }, changes: true, run: async (args) => { const IP = game.itempiles?.API; if (!IP) throw new Error("Item Piles API not available"); if (typeof args?.target !== "string") throw new Error("target must be a Token or Actor UUID"); const doc = await fromUuid(args.target); if (!doc || !(doc.documentName === "Token" || doc.documentName === "Actor")) throw new Error(`target ${args.target} is not a Token or Actor`); if (!IP.isValidItemPile(doc)) throw new Error("Target is not an item pile"); if (!Array.isArray(args.uuids) || !args.uuids.length || args.uuids.length > 20) throw new Error("uuids must be an array of 1-20 Item UUIDs"); if (args.quantity !== undefined && (!Number.isInteger(args.quantity) || args.quantity < 1 || args.quantity > 9999)) throw new Error("quantity must be an integer 1-9999"); if (IP.getActorFlagData(doc).macro) throw new Error("This pile has a macro configured that Item Piles would run; add items through its window instead"); const items = []; for (const u of args.uuids) { if (typeof u !== "string") throw new Error("each uuid must be a string"); const it = await fromUuid(u); if (it?.documentName !== "Item") throw new Error(`${u} is not an Item`); items.push(args.quantity !== undefined ? { item: it, quantity: args.quantity } : { item: it }); } const res = await IP.addItems(doc, items); if (res === false) throw new Error("Item Piles refused the addition (a hook cancelled it)"); return { uuid: doc.uuid, added: (res ?? []).slice(0, 50).map(r => ({ name: r.item?.name, quantity: r.quantity })) }; } },
    // pf2e coins are separate treasure items. Item Piles parses the string against the configured currencies and merges the coins into existing stacks.
    "add-currencies": { description: "Add currency to a pile or actor using Item Piles currencies (pf2e coin items), e.g. '12gp 5sp'.", args: { target: "UUID of the Token or Actor", currencies: "plain amounts with currency abbreviations, like '12gp 5sp' (no dice)" }, changes: true, run: async (args) => { const IP = game.itempiles?.API; if (!IP) throw new Error("Item Piles API not available"); if (typeof args?.target !== "string") throw new Error("target must be a Token or Actor UUID"); const doc = await fromUuid(args.target); if (!doc || !(doc.documentName === "Token" || doc.documentName === "Actor")) throw new Error(`target ${args.target} is not a Token or Actor`); const s = args.currencies; if (typeof s !== "string" || s.length > 100 || !/^\s*(\d{1,7}(\.\d{1,4})?\s*[a-zA-Z]{1,4}\s*,?\s*)+$/.test(s)) throw new Error("currencies must be plain amounts like '12gp 5sp'"); if (IP.isValidItemPile(doc) && IP.getActorFlagData(doc).macro) throw new Error("This pile has a macro configured that Item Piles would run; use its window instead"); await IP.addCurrencies(doc, s); return { uuid: doc.uuid, added: s }; } },
    // Removes coins and makes change from larger denominations using Item Piles' exchange rates. It throws if the actor cannot afford the amount, which raw item edits do not check.
    "remove-currencies": { description: "Remove currency from a pile or actor via Item Piles, optionally making change from larger coins.", args: { target: "UUID of the Token or Actor", currencies: "plain amounts with currency abbreviations, like '3gp' (no dice)", change: "boolean, allow breaking larger coins (default true)" }, changes: true, run: async (args) => { const IP = game.itempiles?.API; if (!IP) throw new Error("Item Piles API not available"); if (typeof args?.target !== "string") throw new Error("target must be a Token or Actor UUID"); const doc = await fromUuid(args.target); if (!doc || !(doc.documentName === "Token" || doc.documentName === "Actor")) throw new Error(`target ${args.target} is not a Token or Actor`); const s = args.currencies; if (typeof s !== "string" || s.length > 100 || !/^\s*(\d{1,7}(\.\d{1,4})?\s*[a-zA-Z]{1,4}\s*,?\s*)+$/.test(s)) throw new Error("currencies must be plain amounts like '3gp'"); if (args.change !== undefined && typeof args.change !== "boolean") throw new Error("change must be boolean"); if (IP.isValidItemPile(doc) && IP.getActorFlagData(doc).macro) throw new Error("This pile has a macro configured that Item Piles would run; use its window instead"); await IP.removeCurrencies(doc, s, { change: args.change ?? true }); return { uuid: doc.uuid, removed: s }; } },
    // Handing a whole pile to a character takes many item creates and deletes plus coin merging. The module does it as one transaction that respects item filters, checks vault space, and handles empty-pile deletion. pf2e coins are items, so they count in itemsMoved.
    "transfer-everything": { description: "Move all items and currencies (respecting Item Piles item filters) from a source pile/actor to a target actor, e.g. loot a pile into a character. An emptied pile/container token may be deleted afterwards per deleteWhenEmpty.", args: { source: "UUID of the source Token or Actor", target: "UUID of the receiving Token or Actor" }, changes: true, run: async (args) => { const IP = game.itempiles?.API; if (!IP) throw new Error("Item Piles API not available"); const get = async (u, label) => { if (typeof u !== "string" || !u) throw new Error(`${label} must be a Token or Actor UUID`); const d = await fromUuid(u); if (!d || !(d.documentName === "Token" || d.documentName === "Actor")) throw new Error(`${label} ${u} is not a Token or Actor`); return d; }; const src = await get(args?.source, "source"); const tgt = await get(args?.target, "target"); if (src.uuid === tgt.uuid) throw new Error("source and target must differ"); for (const d of [src, tgt]) { if (IP.isValidItemPile(d) && IP.getActorFlagData(d).macro) throw new Error(`${d.name} has an Item Piles macro configured; do this in its window instead`); } const res = await IP.transferEverything(src, tgt); if (res === false) throw new Error("Item Piles refused the transfer (a hook cancelled it)"); const attrs = res?.attributesTransferred; return { source: src.uuid, target: tgt.uuid, itemsMoved: (res?.itemsTransferred ?? []).length, attributesMoved: Array.isArray(attrs) ? attrs.length : (attrs ? Object.keys(attrs).length : 0) }; } },
    // The split uses the pile's sharing rules, assigned characters and the sharing bookkeeping flags. Only the module's API implements it. The pre-check avoids a split among zero recipients.
    "split-pile": { description: "Split a loot pile's/container's contents evenly between users' assigned characters (Item Piles Split).", args: { target: "UUID of the pile Token or Actor" }, changes: true, run: async (args) => { const IP = game.itempiles?.API; if (!IP) throw new Error("Item Piles API not available"); if (typeof args?.target !== "string") throw new Error("target must be a Token or Actor UUID"); const doc = await fromUuid(args.target); if (!doc || !(doc.documentName === "Token" || doc.documentName === "Actor")) throw new Error(`target ${args.target} is not a Token or Actor`); if (!IP.isItemPileLootable(doc)) throw new Error("Target is not a pile or container"); const cfg = IP.getActorFlagData(doc); if (cfg.macro) throw new Error("This pile has a macro configured that Item Piles would run; split from its window instead"); const eligible = game.users.filter(u => (u.active || !cfg.activePlayers) && u.character); if (!eligible.length) throw new Error(cfg.activePlayers ? "No logged-in user has an assigned character" : "No user has an assigned character"); const res = await IP.splitItemPileContents(doc); if (res === false) throw new Error("Item Piles refused the split"); return { uuid: doc.uuid, split: true, recipients: eligible.map(u => u.character.name) }; } },
    // Only the module's restock routine uses tablesForPopulate, with its per-table counts and categories. The guard stops an empty table list from just wiping the stock.
    "refresh-merchant": { description: "Re-roll a merchant's stock from its configured Populate Items tables (resets drawn results on world tables).", args: { target: "UUID of the merchant Token or Actor", keepExisting: "boolean, keep current stock and add to it (default false)" }, changes: true, run: async (args) => { const IP = game.itempiles?.API; if (!IP) throw new Error("Item Piles API not available"); if (typeof args?.target !== "string") throw new Error("target must be a Token or Actor UUID"); const doc = await fromUuid(args.target); if (!doc || !(doc.documentName === "Token" || doc.documentName === "Actor")) throw new Error(`target ${args.target} is not a Token or Actor`); if (!IP.isItemPileMerchant(doc)) throw new Error("Target is not an Item Piles merchant"); if (args.keepExisting !== undefined && typeof args.keepExisting !== "boolean") throw new Error("keepExisting must be boolean"); const cfg = IP.getActorFlagData(doc); if (cfg.macro) throw new Error("This merchant has a macro configured that Item Piles would run; refresh from its window instead"); if (!Array.isArray(cfg.tablesForPopulate) || !cfg.tablesForPopulate.length) throw new Error("This merchant has no Populate Items tables configured; set them in the merchant's Populate Items tab first"); const res = await IP.refreshMerchantInventory(doc, { removeExistingActorItems: !args.keepExisting }); if (res === false) throw new Error("Item Piles refused the refresh (a hook cancelled it)"); return { uuid: doc.uuid, added: (res ?? []).slice(0, 50).map(r => ({ name: r.item?.name, quantity: r.quantity })) }; } },
    // Turns a loot or treasure table into pile contents. Items stack and coin text results are parsed, as when the GM drops a table on the pile's window.
    "roll-table-into-pile": { description: "Roll a RollTable N times and add the resulting items (and coin text results like '2d6gp') to a pile or merchant. World tables are reset first.", args: { table: "RollTable UUID (world or compendium)", target: "UUID of the pile Token or Actor", times: "integer 1-20 (default 1)" }, changes: true, run: async (args) => { const IP = game.itempiles?.API; if (!IP) throw new Error("Item Piles API not available"); if (typeof args?.table !== "string") throw new Error("table must be a RollTable UUID"); const table = await fromUuid(args.table); if (table?.documentName !== "RollTable") throw new Error(`${args.table} is not a RollTable`); if (typeof args?.target !== "string") throw new Error("target must be a Token or Actor UUID"); const doc = await fromUuid(args.target); if (!doc || !(doc.documentName === "Token" || doc.documentName === "Actor")) throw new Error(`target ${args.target} is not a Token or Actor`); if (!IP.isValidItemPile(doc)) throw new Error("Target is not an item pile"); if (IP.isItemPileVault(doc)) throw new Error("Vaults do not accept table rolls"); const times = args.times ?? 1; if (!Number.isInteger(times) || times < 1 || times > 20) throw new Error("times must be an integer 1-20"); if (IP.getActorFlagData(doc).macro) throw new Error("This pile has a macro configured that Item Piles would run; use its window instead"); const actor = doc.documentName === "Token" ? doc.actor : doc; if (!actor) throw new Error("Token has no actor"); const res = await IP.rollItemTable(table, { timesToRoll: times, targetActor: actor }); return { uuid: doc.uuid, added: (res ?? []).slice(0, 50).map(r => ({ name: r.item?.name, quantity: r.quantity })) }; } },
    // Pushing a merchant or loot window to players is a socket action that only the module's API can do. It is how a GM says "the shop is open" or "you find this chest".
    "show-pile-to-users": { description: "Open a pile's Item Piles window on players' screens (as their assigned characters).", args: { target: "UUID of the pile Token or Actor", userIds: "optional array of User ids; default all active non-GM users with an assigned character" }, changes: true, run: async (args) => { const IP = game.itempiles?.API; if (!IP) throw new Error("Item Piles API not available"); if (typeof args?.target !== "string") throw new Error("target must be a Token or Actor UUID"); const doc = await fromUuid(args.target); if (!doc || !(doc.documentName === "Token" || doc.documentName === "Actor")) throw new Error(`target ${args.target} is not a Token or Actor`); if (!IP.isValidItemPile(doc)) throw new Error("Target is not an item pile"); if (IP.getActorFlagData(doc).macro) throw new Error("This pile has a macro configured that Item Piles would run on each player's client; show it from its window instead"); let ids; if (args.userIds === undefined) { ids = game.users.filter(u => u.active && !u.isGM && u.character).map(u => u.id); } else { if (!Array.isArray(args.userIds) || !args.userIds.length || args.userIds.length > 20) throw new Error("userIds must be a non-empty array (max 20)"); ids = args.userIds.map(id => { const u = typeof id === "string" ? game.users.get(id) : null; if (!u) throw new Error(`No user with id ${id}`); if (u.isGM) throw new Error(`${u.name} is a GM`); if (!u.character) throw new Error(`${u.name} has no assigned character`); return u.id; }); } if (!ids.length) throw new Error("No active players with an assigned character to show it to"); await IP.renderItemPileInterface(doc, { userIds: ids, useDefaultCharacter: true }); return { uuid: doc.uuid, shownTo: ids }; } },
  },
  // ---- levels (Tag 7.0.3 (commit 6211ec2) of https://github.com/theripper93/Levels; i)
  "levels": {
    // Migration is the module's main remaining job. It rewrites level/levels on placeables, turns Levels drawings into regions, and replaces Execute Script stairs with changeLevel. The generic tools cannot do this safely in one step. Without the command the only route is the startup dialog plus a reload, and its count messages are always wrong. The command calls only the exposed API.migration.migrateDat
    "migrate-scene": { description: "Run the Levels module migration (v13 Levels/Wall Height data -> core v14 Scene Levels) on one world scene. Back up first. While the fastForwardMigration setting is off, prompts may appear in the GM's browser and this waits for them.", args: { scene: "World Scene UUID, e.g. Scene.abc123", force: "optional boolean; re-run even if the scene is already flagged sceneLevelsMigration" }, changes: true, run: async (args) => { const mod = game.modules.get("levels"); const api = mod?.API?.migration ?? CONFIG.Levels?.helpers?.migration; if (!mod?.active || typeof api?.migrateData !== "function") throw new Error("Levels module is not active or its migration API is unavailable"); if (!game.user.isGM) throw new Error("Only a GM can run the Levels migration"); if (typeof args?.scene !== "string" || !/^Scene\.[A-Za-z0-9]{16}$/.test(args.scene)) throw new Error("args.scene must be a world Scene UUID like 'Scene.<16-char id>'"); if (args.force !== undefined && typeof args.force !== "boolean") throw new Error("args.force must be a boolean if given"); const force = args.force === true; const scene = await fromUuid(args.scene); if (!scene || scene.documentName !== "Scene") throw new Error(`No Scene found for ${args.scene}`); const base = { scene: scene.uuid, name: scene.name }; const isLevelsScene = !!(scene.flags.levels?.sceneLevels?.length || scene.walls.find(w => w.flags?.["wall-height"]?.top || w.flags?.["wall-height"]?.bottom)); if (!isLevelsScene) return { ...base, migrated: false, reason: "not a Levels/Wall Height scene" }; const f3d = scene.flags["levels-3d-preview"] ?? {}; if (f3d.enablePlayers || f3d.auto3d || f3d.object3dSight) return { ...base, migrated: false, reason: "3D Canvas scene; Levels migration skips it" }; if (scene.getFlag("levels", "sceneLevelsMigration") && !force) return { ...base, migrated: false, reason: "already migrated; pass force:true to re-run" }; const before = scene.levels?.size ?? 0; await api.migrateData(scene, force); const flagged = !!scene.getFlag("levels", "sceneLevelsMigration"); return { ...base, migrated: flagged, note: flagged ? undefined : "scene not flagged: GM chose Skip scene in a prompt (scene may be partly changed)", levelsBefore: before, levelsAfter: scene.levels?.size ?? 0 }; } },
  },
  // ---- monks-active-tiles (Git tag 14.01 (commit 024e4be657baca308c4689e1d3424c75bd641c2e, 2026-0)
  "monks-active-tiles": {
    // This command is read-only. It is the only safe way to learn the data keys of action types that other modules register at runtime, such as Monk's TokenBar's monks-tokenbar.* actions. Those types are not in the MATT repo, and the skill now refuses to guess their keys. It reads only the registry object MATT exposes as game.MonksActiveTiles.triggerActions (MonksActiveTiles.init sets game.MonksActiveTi
    "describe-actions": {
      description: "List the MATT action types registered in this world (built-in plus those added by other modules through the setupTileActions hook, e.g. Monk's TokenBar), or describe the data fields of one action type.",
      args: { action: "optional action id, e.g. 'monks-tokenbar.requestroll' or 'alter'; omit to list all ids" },
      changes: false,
      run: async (args) => {
        const api = game.MonksActiveTiles;
        if (!game.modules.get("monks-active-tiles")?.active || !api?.triggerActions || typeof api.triggerActions !== "object") throw new Error("Monk's Active Tile Triggers is not active");
        const actions = api.triggerActions;
        const loc = (k) => (typeof k === "string" ? game.i18n.localize(k) : "");
        const id = args?.action;
        if (id === undefined || id === null || id === "") {
          return Object.entries(actions).map(([key, a]) => ({ id: key, name: loc(a?.name), group: a?.group ?? "actions", hidden: a?.visible === false || undefined }));
        }
        if (typeof id !== "string" || id.length > 100) throw new Error("action must be an action id string of at most 100 characters");
        if (!Object.prototype.hasOwnProperty.call(actions, id)) throw new Error(`Unknown MATT action id: ${id}`);
        const def = actions[id];
        const ctrls = (Array.isArray(def?.ctrls) ? def.ctrls : []).filter(c => c && typeof c.id === "string").map(c => {
          const out = { id: c.id, name: loc(c.name), type: c.type };
          if (typeof c.subtype === "string") out.subtype = c.subtype;
          if (c.required === true) out.required = true;
          if (c.defvalue !== undefined && typeof c.defvalue !== "function" && (c.defvalue === null || typeof c.defvalue !== "object")) out.default = c.defvalue;
          if (typeof c.list === "string") {
            const vals = def.values?.[c.list];
            if (vals && typeof vals === "object") out.values = Object.keys(vals);
          } else if (typeof c.list === "function") {
            out.values = "dynamic (see the action's config window)";
          }
          if (Array.isArray(c.options?.show)) out.targets = c.options.show.filter(s => typeof s === "string");
          if (typeof c.help === "string") out.help = c.help.replace(/<[^>]*>/g, "").slice(0, 300);
          return out;
        });
        return { id, name: loc(def?.name), group: def?.group ?? "actions", gmOnly: def?.requiresGM === true, batch: def?.batch === true, hidden: def?.visible === false, ctrls };
      }
    },
  },
  // ---- monks-combat-details (Tag 14.03 (commit 311c490626d1fda5d63a367922f89a01e7ac7099). This is t)
  "monks-combat-details": {
    // The generic tools cannot call game.pf2e.gm.calculateXP or the module's getCR, so the assistant cannot reproduce the 'XP Bud.' figure and the Trivial-to-Extreme rating the tracker shows. That display is GM-only, on the sidebar only, and off by default in pf2e. The command is read-only. It calls the real static MonksCombatDetails.getCR(combat) and the crChallenge table, with the same Math.clamp(cr, 
    "encounter-rating": { description: "pf2e only. Return the encounter XP budget and Trivial-to-Extreme rating that Monk's Combat Details shows on the combat tracker (game.MonksCombatDetails.getCR -> game.pf2e.gm.calculateXP; party = Friendly-disposition tokens, hazards counted separately). Read-only.", args: { combat: "optional Combat UUID (e.g. Combat.abc123); defaults to the viewed combat" }, changes: false, run: async (args = {}) => { const MCD = game.MonksCombatDetails; if (!MCD || typeof MCD.getCR !== "function") throw new Error("Monk's Combat Details is not active or getCR is unavailable"); if (game.system.id !== "pf2e") throw new Error(`encounter-rating supports only pf2e, not ${game.system.id}`); if (!Array.isArray(MCD.xpchart) || !Array.isArray(MCD.crChallenge)) throw new Error("Monk's Combat Details has not initialised its XP tables"); let combat; if (args.combat !== undefined && args.combat !== null && args.combat !== "") { if (typeof args.combat !== "string" || !/^Combat\.[A-Za-z0-9]{16}$/.test(args.combat)) throw new Error("combat must be a Combat UUID like 'Combat.<16-char id>'"); combat = await fromUuid(args.combat); if (!(combat instanceof foundry.documents.Combat)) throw new Error(`No Combat found for ${args.combat}`); } else { combat = game.combats.viewed; if (!combat) throw new Error("No combat is being viewed; pass a Combat UUID"); } if (combat.combatants.size === 0) return { combat: combat.uuid, combatants: 0, rating: null }; let data; try { data = MCD.getCR(combat); } catch (err) { throw new Error(`getCR failed: ${err?.message ?? err}`); } const levels = MCD.crChallenge; const idx = Math.clamp(Number(data?.cr) || 0, 1, levels.length - 1); return { combat: combat.uuid, combatants: combat.combatants.size, partySize: data?.count ?? 0, xpBudget: data?.xp ?? null, rating: levels[idx] ? game.i18n.localize(levels[idx].text) : null, warning: (data?.count ?? 0) === 0 ? "No Friendly-disposition tokens in this combat, so the party is empty and the rating is not meaningful" : undefined }; } },
  },
  // ---- monks-sound-enhancements (Tag 14.01 (commit a364bff93168dc46b3679abafdad4145c584059b), which mat)
  "monks-sound-enhancements": {
    // No generic tool can play audio. TokenDocument.playSound is the entry point the module uses itself from the HUD, its combat hook and its Monk's Active Tiles action, and it broadcasts over the module socket. The command accepts only a UUID and an action from a fixed list and runs no code from either. Fix: the legacy fallback used getFlag('monks-little-details'), which throws when that module isn't a
    "play-token-sound": { description: "Play, stop or toggle a token's Monk's Sound Enhancements actor sound effect for all clients (same as the Token HUD speaker button).", args: { token: "TokenDocument UUID, e.g. Scene.<sid>.Token.<tid>", action: "toggle (default) | play | stop" }, changes: true, run: async (args) => { if (!game.user.isGM) throw new Error("GM only"); if (!game.modules.get("monks-sound-enhancements")?.active) throw new Error("monks-sound-enhancements is not active"); if (typeof args?.token !== "string" || !args.token) throw new Error("token (TokenDocument UUID) is required"); const action = args.action ?? "toggle"; if (!["toggle", "play", "stop"].includes(action)) throw new Error("action must be toggle, play or stop"); const doc = await fromUuid(args.token); if (!(doc instanceof foundry.documents.TokenDocument)) throw new Error("UUID does not resolve to a TokenDocument"); if (typeof doc.playSound !== "function") throw new Error("TokenDocument.playSound is not available (module not initialised)"); const actor = doc.actor; if (!actor) throw new Error("Token has no actor"); const path = foundry.utils.getProperty(actor, "flags.monks-sound-enhancements.sound-effect") ?? foundry.utils.getProperty(actor, "flags.monks-little-details.sound-effect"); if (!path && action !== "stop") throw new Error("This token's actor has no sound-effect flag"); const wasPlaying = !!doc.soundeffect?.playing; doc.playSound(action === "toggle" ? {} : { action }); return { token: doc.uuid, name: doc.name, action, wasPlaying }; } },
    // The module's inventory play button looks for '.item-detail.item-controls button[data-action="equip"]', so it probably doesn't appear on pf2e sheets. Item.playSound is then the only way to play an item sound to all clients. Fix: the flag is now read with getProperty, which also covers the legacy key that loadSoundEffect falls back to.
    "play-item-sound": { description: "Play, stop or toggle an item's Monk's Sound Enhancements sound effect for all clients.", args: { item: "Item UUID, e.g. Actor.<aid>.Item.<iid>", action: "toggle (default) | play | stop" }, changes: true, run: async (args) => { if (!game.user.isGM) throw new Error("GM only"); if (!game.modules.get("monks-sound-enhancements")?.active) throw new Error("monks-sound-enhancements is not active"); if (typeof args?.item !== "string" || !args.item) throw new Error("item (Item UUID) is required"); const action = args.action ?? "toggle"; if (!["toggle", "play", "stop"].includes(action)) throw new Error("action must be toggle, play or stop"); const doc = await fromUuid(args.item); if (!(doc instanceof foundry.documents.Item)) throw new Error("UUID does not resolve to an Item"); if (typeof doc.playSound !== "function") throw new Error("Item.playSound is not available (module not initialised)"); const path = foundry.utils.getProperty(doc, "flags.monks-sound-enhancements.sound-effect") ?? foundry.utils.getProperty(doc, "flags.monks-little-details.sound-effect"); if (!path && action !== "stop") throw new Error("This item has no sound-effect flag"); const wasPlaying = !!doc.soundeffect?.playing; doc.playSound(action === "toggle" ? {} : { action }); return { item: doc.uuid, name: doc.name, action, wasPlaying }; } },
  },
  // ---- monks-tokenbar (Tag 14.01 (commit e5e89d9935c580d1a4b43e2e03a19dc245e49372), checked o)
  "monks-tokenbar": {
    // The generic tools cannot create a working TokenBar request card: SavingThrowApp builds the flags, the whisper list and the roll buttons. This is the main GM workflow (group or secret checks with a DC and pf2e degrees of success). It calls only game.MonksTokenBar.requestRoll(entries, {silent:true, ...}), which exists in 14.01 and returns the ChatMessage when options.fastForward is not set. autoRoll
    "request-roll": {
      description: "Post a Monk's TokenBar Request Roll chat card for tokens/actors without opening the dialog; optionally the GM rolls for everyone at once. Returns the ChatMessage id; read results from flags.monks-tokenbar on that message.",
      args: {
        tokens: "array of Token UUIDs (on the scene the GM is viewing) or Actor UUIDs; an Actor with a linked token on that scene is replaced by the token; a party actor expands to its members",
        request: "one key or an array of keys (array = player picks one): attribute:perception, save:fortitude|reflex|will, skill:<CONFIG.PF2E.skills key>, lore:<slug>, dice:1d2|1d4|1d6|1d8|1d10|1d12|1d20|1d100",
        dc: "optional integer DC 1-100",
        showdc: "optional boolean, show the DC to players",
        rollmode: "roll | gmroll | blindroll | selfroll (default roll)",
        flavor: "optional plain-text flavor, max 200 chars",
        autoRoll: "optional boolean: GM rolls for every listed token immediately"
      },
      changes: true,
      run: async (args) => {
        const api = game.MonksTokenBar;
        if (!api?.requestRoll) throw new Error("Monk's TokenBar API (game.MonksTokenBar) is not available; is the module active?");
        if (!game.user.isGM) throw new Error("Must run as a GM");
        args = args ?? {};
        const uuids = Array.isArray(args.tokens) ? args.tokens : (typeof args.tokens === "string" ? [args.tokens] : null);
        if (!uuids || uuids.length === 0) throw new Error("tokens must be a non-empty array of Token or Actor UUIDs");
        if (uuids.length > 50) throw new Error("At most 50 tokens per request");
        const targets = [];
        const seen = new Set();
        const push = (obj, key) => { if (!seen.has(key)) { seen.add(key); targets.push(obj); } };
        const pushActor = (actor) => {
          if (["party", "group"].includes(actor.type)) throw new Error(`${actor.name} is a ${actor.type}; pass its members`);
          const tok = actor.getActiveTokens(true)[0];
          if (tok) push(tok, tok.document.uuid); else push(actor, actor.uuid);
        };
        for (const uuid of uuids) {
          if (typeof uuid !== "string" || !uuid.length) throw new Error("Each token entry must be a UUID string");
          const doc = await fromUuid(uuid);
          if (!doc) throw new Error(`No document found for ${uuid}`);
          if (doc.documentName === "Token") {
            if (doc.parent?.id !== canvas.scene?.id || !doc.object) throw new Error(`Token ${uuid} is not on the scene the GM is currently viewing`);
            if (!doc.actor) throw new Error(`Token ${uuid} has no actor`);
            if (["party", "group"].includes(doc.actor.type)) throw new Error(`Token ${uuid} is a ${doc.actor.type}; pass the party Actor UUID or its members`);
            push(doc.object, doc.uuid);
          } else if (doc.documentName === "Actor") {
            if (doc.type === "party") {
              for (const m of Array.from(doc.members ?? [])) if (m) pushActor(m);
            } else pushActor(doc);
          } else throw new Error(`${uuid} is a ${doc.documentName}, expected a Token or Actor`);
        }
        if (targets.length === 0) throw new Error("No rollable actors resolved from tokens");
    
        const reqIn = Array.isArray(args.request) ? args.request : [args.request];
        if (reqIn.length === 0 || reqIn.length > 10) throw new Error("request must be 1 to 10 keys");
        const DICE = ["1d2", "1d4", "1d6", "1d8", "1d10", "1d12", "1d20", "1d100"];
        const requests = reqIn.map(r => {
          if (typeof r !== "string" || !/^[a-z]+:[a-z0-9-]+$/i.test(r)) throw new Error(`Bad request "${r}"; use type:key such as save:reflex`);
          let [type, key] = r.split(":");
          type = type.toLowerCase(); key = key.toLowerCase();
          if (type === "attribute") { if (key !== "perception") throw new Error("attribute requests only support attribute:perception"); }
          else if (type === "save") { if (!["fortitude", "reflex", "will"].includes(key)) throw new Error(`Unknown save ${key}`); }
          else if (type === "skill") { if (!(key in (CONFIG.PF2E?.skills ?? {}))) throw new Error(`Unknown pf2e skill ${key}`); }
          else if (type === "dice") { if (!DICE.includes(key)) throw new Error(`dice must be one of ${DICE.join(", ")}`); }
          else if (type !== "lore") throw new Error(`Unsupported request type ${type}; use attribute, save, skill, lore or dice`);
          return { type, key };
        });
    
        const rollmode = args.rollmode ?? "roll";
        if (!["roll", "gmroll", "blindroll", "selfroll"].includes(rollmode)) throw new Error("rollmode must be roll, gmroll, blindroll or selfroll");
        let dc;
        if (args.dc !== undefined && args.dc !== null && args.dc !== "") {
          dc = Number(args.dc);
          if (!Number.isInteger(dc) || dc < 1 || dc > 100) throw new Error("dc must be an integer between 1 and 100");
        }
        if (args.showdc !== undefined && typeof args.showdc !== "boolean") throw new Error("showdc must be a boolean");
        if (args.autoRoll !== undefined && typeof args.autoRoll !== "boolean") throw new Error("autoRoll must be a boolean");
        let flavor;
        if (args.flavor !== undefined && args.flavor !== null) {
          if (typeof args.flavor !== "string" || args.flavor.length > 200) throw new Error("flavor must be a string of at most 200 characters");
          flavor = args.flavor.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
        }
    
        const entries = targets.map(t => ({ token: t, fastForward: args.autoRoll === true }));
        const msg = await api.requestRoll(entries, { request: requests, dc, showdc: args.showdc === true, rollmode, flavor, silent: true });
        if (!msg?.id) throw new Error("Monk's TokenBar did not create the request card (see the GM's notifications)");
        return { messageId: msg.id, uuid: msg.uuid, tokens: targets.length, requests: requests.map(r => `${r.type}:${r.key}`), rollmode, autoRoll: args.autoRoll === true };
      }
    },
    // Only ContestedRollApp can build a contested card (won/failed/tied, with interactive roll buttons). This uses game.MonksTokenBar.requestContestedRoll(request0, request1, {silent:true}), which returns the message when options.fastForward is unset. Changes from the proposal: only Tokens are accepted, because an Actor entry throws at `item.token.document.hidden` in doRequestRoll. Lore and dice were dr
    "contested-roll": {
      description: "Post a Monk's TokenBar Contested Roll chat card between two tokens without opening the dialog. Returns the ChatMessage id; results are in flags.monks-tokenbar.token<id>.passed (waiting/won/failed/tied).",
      args: {
        tokenA: "Token UUID on the scene the GM is viewing (an Actor UUID only if it has a linked token there)",
        requestA: "attribute:perception | save:<fortitude|reflex|will> | skill:<CONFIG.PF2E.skills key>",
        tokenB: "Token UUID (same rules as tokenA)",
        requestB: "same form as requestA",
        rollmode: "roll | gmroll | blindroll | selfroll (default roll)",
        flavor: "optional plain-text flavor, max 200 chars",
        autoRoll: "optional boolean: GM rolls both sides immediately"
      },
      changes: true,
      run: async (args) => {
        const api = game.MonksTokenBar;
        if (!api?.requestContestedRoll) throw new Error("Monk's TokenBar API (game.MonksTokenBar) is not available; is the module active?");
        if (!game.user.isGM) throw new Error("Must run as a GM");
        args = args ?? {};
        const resolve = async (uuid, label) => {
          if (typeof uuid !== "string" || !uuid.length) throw new Error(`${label} must be a Token UUID`);
          const doc = await fromUuid(uuid);
          if (!doc) throw new Error(`No document found for ${uuid}`);
          let tokenDoc;
          if (doc.documentName === "Token") tokenDoc = doc;
          else if (doc.documentName === "Actor") {
            const tok = doc.getActiveTokens(true)[0];
            if (!tok) throw new Error(`${label}: actor ${doc.name} has no linked token on the scene the GM is viewing; pass a Token UUID`);
            tokenDoc = tok.document;
          } else throw new Error(`${uuid} is a ${doc.documentName}, expected a Token`);
          if (tokenDoc.parent?.id !== canvas.scene?.id || !tokenDoc.object) throw new Error(`${label} is not on the scene the GM is currently viewing`);
          if (!tokenDoc.actor) throw new Error(`${label} has no actor`);
          if (["party", "group"].includes(tokenDoc.actor.type)) throw new Error(`${label} must be a single creature, not a ${tokenDoc.actor.type}`);
          return tokenDoc.object;
        };
        const parseReq = (r, label) => {
          if (typeof r !== "string" || !/^[a-z]+:[a-z0-9-]+$/i.test(r)) throw new Error(`Bad ${label} "${r}"; use type:key such as skill:athletics`);
          let [type, key] = r.split(":");
          type = type.toLowerCase(); key = key.toLowerCase();
          if (type === "attribute") { if (key !== "perception") throw new Error("attribute requests only support attribute:perception"); }
          else if (type === "save") { if (!["fortitude", "reflex", "will"].includes(key)) throw new Error(`Unknown save ${key}`); }
          else if (type === "skill") { if (!(key in (CONFIG.PF2E?.skills ?? {}))) throw new Error(`Unknown pf2e skill ${key}`); }
          else throw new Error(`Unsupported ${label} type ${type}; use attribute, save or skill`);
          return { type, key };
        };
        const a = await resolve(args.tokenA, "tokenA");
        const b = await resolve(args.tokenB, "tokenB");
        if (a.id === b.id) throw new Error("tokenA and tokenB must differ");
        const reqA = parseReq(args.requestA, "requestA");
        const reqB = parseReq(args.requestB, "requestB");
        const rollmode = args.rollmode ?? "roll";
        if (!["roll", "gmroll", "blindroll", "selfroll"].includes(rollmode)) throw new Error("rollmode must be roll, gmroll, blindroll or selfroll");
        if (args.autoRoll !== undefined && typeof args.autoRoll !== "boolean") throw new Error("autoRoll must be a boolean");
        let flavor;
        if (args.flavor !== undefined && args.flavor !== null) {
          if (typeof args.flavor !== "string" || args.flavor.length > 200) throw new Error("flavor must be a string of at most 200 characters");
          flavor = args.flavor.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
        }
        const ff = args.autoRoll === true;
        const msg = await api.requestContestedRoll({ token: a, request: reqA, fastForward: ff }, { token: b, request: reqB, fastForward: ff }, { rollmode, flavor, silent: true });
        if (!msg?.id) throw new Error("Monk's TokenBar did not create the contested roll card (see the GM's notifications)");
        return { messageId: msg.id, uuid: msg.uuid, requestA: `${reqA.type}:${reqA.key}`, requestB: `${reqB.type}:${reqB.key}`, rollmode, autoRoll: ff };
      }
    },
    // update-document and set-setting can write the raw values, but they skip the module's player notifications, and a raw global change leaves stale per-token overrides. game.MonksTokenBar.changeMovement(movement, tokens?) exists in 14.01. It routes to changeGlobalMovement (sets the setting, nulls the overrides of tokens on the bar, notifies) or to changeTokenMovement (writes null when the value equals
    "change-movement": {
      description: "Set Monk's TokenBar movement restriction (free/none/combat) globally, or as a per-token override. A global change clears the overrides of tokens on the GM's bar; players are notified if notify-on-change is on.",
      args: {
        movement: "free | none | combat",
        tokens: "optional array of Token UUIDs on the scene the GM is viewing; omit for global"
      },
      changes: true,
      run: async (args) => {
        const api = game.MonksTokenBar;
        if (!api?.changeMovement) throw new Error("Monk's TokenBar API (game.MonksTokenBar) is not available; is the module active?");
        if (!game.user.isGM) throw new Error("Must run as a GM");
        args = args ?? {};
        const movement = args.movement;
        if (!["free", "none", "combat"].includes(movement)) throw new Error("movement must be free, none or combat");
        const notify = game.settings.get("monks-tokenbar", "notify-on-change");
        if (args.tokens === undefined || args.tokens === null) {
          if (movement === "combat" && !game.combat?.started) throw new Error("combat movement needs a started combat");
          const previous = game.settings.get("monks-tokenbar", "movement");
          api.changeMovement(movement);
          return { scope: "global", previous, requested: movement, notified: notify };
        }
        const uuids = Array.isArray(args.tokens) ? args.tokens : (typeof args.tokens === "string" ? [args.tokens] : null);
        if (!uuids || uuids.length === 0 || uuids.length > 50) throw new Error("tokens must be 1 to 50 Token UUIDs");
        const placeables = [];
        for (const uuid of uuids) {
          if (typeof uuid !== "string") throw new Error("Each token must be a UUID string");
          const doc = await fromUuid(uuid);
          if (doc?.documentName !== "Token") throw new Error(`${uuid} is not a Token`);
          if (doc.parent?.id !== canvas.scene?.id || !doc.object) throw new Error(`Token ${uuid} is not on the scene the GM is currently viewing`);
          if (["party", "group"].includes(doc.actor?.type)) throw new Error(`Token ${uuid} is a ${doc.actor.type} token; the module would apply the change to its member actors, not the token`);
          placeables.push(doc.object);
        }
        const global = game.settings.get("monks-tokenbar", "movement");
        api.changeMovement(movement, placeables);
        return { scope: "tokens", requested: movement, global, clearsOverride: movement === global, tokens: placeables.length, notified: notify };
      }
    },
  },
  // ---- perceptive (Tag v6.0.9 (commit abc4aca572ee8babe14a5f589d079154d718eed1). module.j)
  "perceptive": {
    // The answer depends on live canvas geometry (range from placeable centres), the spotter's computed passive Perception and vision level, and the object's light-level modifier, all evaluated by Perceptive on the client. The generic tools can only read the stored flags. Perceptive's own MATT integration calls this same API function.
    "is-spotted-by": { description: "Read-only. Calls Perceptive's api.isSpottedby for a Token, Tile or door Wall and a spotter Token, both on the scene the GM is viewing. true means: the spotter's token ID is in the object's SpottedbyFlag, OR the object's PPDCFlag (+ stored light-level modifier + range modifier) is at most the spotter's passive Perception (pf2e: Perception DC), OR (tokens/tiles) nothing hides it (not GM-hidden, not Perceptive-stealthing, no invisible/hidden ActiveEffect status). It applies the spotter's SpottingRangeFlag or the SpottingRange setting even if ApplyRange is never. It ignores pf2e degrees of success and PPDiceFlag, and objects with PPPLFlag > 0 only count via SpottedbyFlag, so under UsePf2eRules it can differ from what players see.", args: { object: "UUID of the Token, Tile or Wall (door) to test", spotter: "UUID of the spotting Token", ignoreRange: "optional boolean: skip the range check (default false)" }, changes: false, run: async (args) => { const mod = game.modules.get("perceptive"); if (!mod?.active || typeof mod.api?.isSpottedby !== "function") throw new Error("Perceptive is not active in this world"); if (typeof args?.object !== "string" || !args.object) throw new Error("object must be a UUID string"); if (typeof args?.spotter !== "string" || !args.spotter) throw new Error("spotter must be a UUID string"); if (args.ignoreRange !== undefined && typeof args.ignoreRange !== "boolean") throw new Error("ignoreRange must be a boolean if given"); const obj = await fromUuid(args.object); const spotter = await fromUuid(args.spotter); if (!obj || !["Token", "Wall", "Tile"].includes(obj.documentName)) throw new Error("object must resolve to a Token, Wall or Tile"); if (obj.documentName === "Wall" && !(obj.door > 0)) throw new Error("a Wall object must be a door"); if (!spotter || spotter.documentName !== "Token") throw new Error("spotter must resolve to a Token"); if (!obj.parent || obj.parent.id !== spotter.parent?.id) throw new Error("object and spotter must be on the same scene"); if (canvas?.scene?.id !== obj.parent.id || !obj.object || !spotter.object) throw new Error("the GM must be viewing the scene that holds both documents"); const checks = { LOS: false, Range: args.ignoreRange !== true, Effects: obj.documentName !== "Wall", Hidden: true, canbeSpotted: true }; const spotted = await mod.api.isSpottedby(obj, spotter, checks); const f = obj.flags?.perceptive ?? {}; return { object: obj.name ?? obj.id, documentName: obj.documentName, spotter: spotter.name, spotted: Boolean(spotted), hidden: obj.documentName === "Wall" ? obj.door === 2 : Boolean(obj.hidden), canbeSpotted: Boolean(f.canbeSpottedFlag), ppdc: f.PPDCFlag ?? -1, inSpottedByList: Array.isArray(f.SpottedbyFlag) && f.SpottedbyFlag.includes(spotter.id) }; } },
    // Perceptive computes illumination from canvas light shapes and darkness regions, which no generic tool can evaluate. It uses the pure api.LightingLevel rather than api.LightLevel, because LightLevel writes LightLevelFlag when the caller owns the token, so this command changes nothing.
    "light-level": { description: "Read-only. Returns Perceptive's illumination level at a token's centre (0 dark, 1 dim, 2 bright) via api.LightingLevel. It uses the scene's SceneBrightEndFlag/SceneDimEndFlag, lights, token lights and darkness regions, plus elevation if the Light3Dcalc setting is on. Also returns the stored LightLevelFlag, which is what the spotting DC modifiers actually read. The token must be on the scene the GM is viewing.", args: { token: "UUID of a Token on the viewed scene" }, changes: false, run: async (args) => { const mod = game.modules.get("perceptive"); if (!mod?.active || typeof mod.api?.LightingLevel !== "function") throw new Error("Perceptive is not active in this world"); if (typeof args?.token !== "string" || !args.token) throw new Error("token must be a UUID string"); const tok = await fromUuid(args.token); if (!tok || tok.documentName !== "Token") throw new Error("token must resolve to a Token"); if (!tok.parent || canvas?.scene?.id !== tok.parent.id || !tok.object) throw new Error("the GM must be viewing the token's scene"); const c = tok.object.center; const point = { x: c.x, y: c.y }; if (game.settings.get("perceptive", "Light3Dcalc")) point.elevation = tok.elevation; const level = mod.api.LightingLevel(point, tok.parent); return { token: tok.name, level, label: ["dark", "dim", "bright"][level] ?? String(level), storedLightLevelFlag: tok.flags?.perceptive?.LightLevelFlag ?? null }; } },
  },
  // ---- pf2e-dailies (Tag 4.24.0 (commit 7dee63856980ee841d1789cb9ea2cb4ba6cb5390) of https:)
  "pf2e-dailies": {
    // The Accept logic exists only in the module's window, and the generic tools cannot open it. This uses the real API (canPrepareDailies and openDailiesInterface, both (actor)) to bring the window up on the GM's client without browsing to the sheet. It writes nothing itself.
    "open-interface": {
      description: "Open the PF2e Dailies preparation window for a character on the GM's screen (only if the character can prepare, i.e. flags.pf2e-dailies.rested is not false). The GM then makes the choices and clicks Accept.",
      args: { actor: "UUID of a character Actor, e.g. Actor.abc123" },
      changes: false,
      run: async (args) => {
        const api = game.dailies?.api;
        if (!api) throw new Error("PF2e Dailies API (game.dailies.api) is not available; is the module active?");
        if (typeof args?.actor !== "string" || !args.actor.trim()) throw new Error("actor must be an Actor UUID string");
        const actor = await fromUuid(args.actor.trim());
        if (!(actor instanceof Actor) || actor.type !== "character") throw new Error("actor must resolve to a character Actor");
        if (!api.canPrepareDailies(actor)) {
          return { opened: false, actor: actor.name, reason: "Already prepared (flags.pf2e-dailies.rested is false); use the system's Rest for the Night first" };
        }
        await api.openDailiesInterface(actor);
        return { opened: true, actor: actor.name };
      }
    },
    // This is read-only. It applies the module's zod validation of the staff and spell-server flag and its canCastRank rule, which falls back to spontaneous slots when the staff is not expended. Raw flag reads cannot reproduce that, and it answers questions like 'can I still cast a rank-3 spell from my staff?'. Every call exists in 4.24.0: staves and spellServers getData, getItem and canCastRank, getDis
    "status": {
      description: "Summarise PF2e Dailies state for a character: can prepare, disabled dailies, prepared staff/spell server (charges, expended, spell count, castable ranks per the module's rule), prepared commander tactics.",
      args: { actor: "UUID of a character Actor" },
      changes: false,
      run: async (args) => {
        const api = game.dailies?.api;
        if (!api) throw new Error("PF2e Dailies API (game.dailies.api) is not available; is the module active?");
        if (typeof args?.actor !== "string" || !args.actor.trim()) throw new Error("actor must be an Actor UUID string");
        const actor = await fromUuid(args.actor.trim());
        if (!(actor instanceof Actor) || actor.type !== "character") throw new Error("actor must resolve to a character Actor");
        const activation = (ns) => {
          const data = ns.getData(actor);
          if (!data) return null;
          const item = ns.getItem(actor);
          const castableRanks = [];
          for (let r = 1; r <= 10; r++) if (ns.canCastRank(actor, r) === true) castableRanks.push(r);
          return { itemId: data.staffId, itemName: item?.name ?? null, itemMissing: !item, charges: { value: data.charges.value, max: data.charges.max }, expended: data.expended, spellCount: data.spells.length, castableRanks };
        };
        const disabledFlat = api.getDisabledDailies(actor);
        return {
          actor: actor.name,
          canPrepare: api.canPrepareDailies(actor),
          disabled: Object.keys(disabledFlat).filter((k) => disabledFlat[k] === true),
          staff: activation(api.staves),
          spellServer: activation(api.spellServers),
          commanderTactics: api.commander.getTactics(actor).map((id) => ({ id, name: actor.items.get(id)?.name ?? null }))
        };
      }
    },
    // This uses the module's own setter, staves or spellServers setChargesValue(actor, value?), which exists in 4.24.0. The setter re-validates the flag and clamps to the prepared maximum, so nobody has to hand-write the nested extra.dailies flag with update-document. It changes the world, so changes:true.
    "set-activation-charges": {
      description: "Set (or refill) the charges of a character's prepared staff or spell server via the PF2e Dailies API; value is clamped to 0..max by the module.",
      args: { actor: "UUID of a character Actor", type: "'staves' or 'servers'", value: "optional non-negative integer; omit to refill to max" },
      changes: true,
      run: async (args) => {
        const api = game.dailies?.api;
        if (!api) throw new Error("PF2e Dailies API (game.dailies.api) is not available; is the module active?");
        if (typeof args?.actor !== "string" || !args.actor.trim()) throw new Error("actor must be an Actor UUID string");
        if (args.type !== "staves" && args.type !== "servers") throw new Error("type must be 'staves' or 'servers'");
        let value;
        if (args.value !== undefined && args.value !== null && args.value !== "") {
          if (typeof args.value !== "number" && !(typeof args.value === "string" && /^\d+$/.test(args.value.trim()))) throw new Error("value must be a non-negative integer");
          value = Number(args.value);
          if (!Number.isInteger(value) || value < 0) throw new Error("value must be a non-negative integer");
        }
        const actor = await fromUuid(args.actor.trim());
        if (!(actor instanceof Actor) || actor.type !== "character") throw new Error("actor must resolve to a character Actor");
        const ns = args.type === "staves" ? api.staves : api.spellServers;
        const data = ns.getData(actor);
        if (!data) throw new Error(`No valid prepared ${args.type === "staves" ? "staff" : "spell server"} on ${actor.name}`);
        const result = ns.setChargesValue(actor, value);
        if (result) await result;
        const after = ns.getData(actor);
        return { actor: actor.name, type: args.type, before: data.charges.value, after: after?.charges.value ?? null, max: data.charges.max, written: !!result };
      }
    },
  },
  // ---- pf2e-extempore-effects (Tag 1.14.3 (commit 8933f7e4a08609343c128f9875fa3dc4dad6343f) of https:)
  "pf2e-extempore-effects": {
    // createEffect(item) is exported on window.pf2eExtempore in 1.14.3. It applies the module's duration, frequency and affliction-stage parsing, check-link injection, origin links and image choice, which the generic tools cannot reproduce exactly. It only builds data, so creation goes through Foundry's own createEmbeddedDocuments. The command lets you set unidentified explicitly because createEffect ot
    "create-effect-from-item": { description: "Build an Extempore effect from an item (spell, action, feat, strike, affliction, consumable) with the module's own window.pf2eExtempore.createEffect, then create it on each target actor or token.", args: { itemUuid: "UUID of the source Item (world, embedded or compendium)", targets: "array (or comma-separated string) of 1-50 Actor or Token UUIDs to receive the effect", secret: "optional boolean; overrides system.unidentified" }, changes: true, run: async (args) => { const api = window.pf2eExtempore; if (typeof api?.createEffect !== 'function') throw new Error('pf2e-extempore-effects API (window.pf2eExtempore) not available'); if (typeof args?.itemUuid !== 'string' || !args.itemUuid) throw new Error('itemUuid is required'); const item = await fromUuid(args.itemUuid); if (!item || item.documentName !== 'Item') throw new Error(`No Item found at ${args.itemUuid}`); if (item.type === 'effect' || item.type === 'condition') throw new Error('Item is already an effect/condition; copy it with create-document instead'); let targets = args.targets; if (typeof targets === 'string') targets = targets.split(',').map(s => s.trim()).filter(Boolean); if (!Array.isArray(targets) || targets.length === 0 || targets.length > 50) throw new Error('targets must be 1-50 Actor/Token UUIDs'); if (args.secret !== undefined && typeof args.secret !== 'boolean') throw new Error('secret must be a boolean'); const actors = []; const seen = new Set(); for (const uuid of targets) { if (typeof uuid !== 'string' || !uuid) throw new Error('each target must be a UUID string'); const doc = await fromUuid(uuid); const actor = doc?.documentName === 'Actor' ? doc : doc?.documentName === 'Token' ? doc.actor : null; if (!actor) throw new Error(`Target ${uuid} is not an Actor or a Token with an actor`); if (seen.has(actor.uuid)) continue; seen.add(actor.uuid); actors.push(actor); } const data = await api.createEffect(item); if (args.secret !== undefined) data.system.unidentified = args.secret; const created = []; for (const actor of actors) { const [eff] = await actor.createEmbeddedDocuments('Item', [foundry.utils.deepClone(data)]); created.push({ actor: actor.name, uuid: eff?.uuid ?? null }); } return { name: data.name, duration: data.system.duration, unidentified: !!data.system.unidentified, created }; } },
    // This is the module's main feature, and otherwise it exists only as a chat context-menu click the assistant cannot make. The command calls only the four builders exported on window.pf2eExtempore and Foundry document methods. It copies the module's private selection logic from the 1.14.3 source, because those helpers are not exported. Nothing from the message or args is evaluated; message HTML only 
    "create-effect-from-message": { description: "Do what the chat right-click 'Extempore Effect' option does for an existing chat message (same source choice as the module: origin item, strike attack effect, roll-note item, equipment-srd fallback for a used consumable, recharge roll, plain text, itemless card), creating the effect on each target.", args: { messageId: "ChatMessage id or UUID", targets: "array (or comma-separated string) of 1-50 Actor or Token UUIDs", secret: "optional boolean; overrides system.unidentified" }, changes: true, run: async (args) => { const api = window.pf2eExtempore; if (!api || ['createEffect', 'createEffectFromRechargeRoll', 'createEffectFromPureTextMessage', 'createEffectFromItemlessMessage'].some(f => typeof api[f] !== 'function')) throw new Error('pf2e-extempore-effects API (window.pf2eExtempore) not available'); if (typeof args?.messageId !== 'string' || !args.messageId) throw new Error('messageId is required'); const message = args.messageId.includes('.') ? await fromUuid(args.messageId) : game.messages.get(args.messageId); if (!message || message.documentName !== 'ChatMessage') throw new Error(`No ChatMessage ${args.messageId}`); let targets = args.targets; if (typeof targets === 'string') targets = targets.split(',').map(s => s.trim()).filter(Boolean); if (!Array.isArray(targets) || targets.length === 0 || targets.length > 50) throw new Error('targets must be 1-50 Actor/Token UUIDs'); if (args.secret !== undefined && typeof args.secret !== 'boolean') throw new Error('secret must be a boolean'); const actors = []; const seen = new Set(); for (const uuid of targets) { if (typeof uuid !== 'string' || !uuid) throw new Error('each target must be a UUID string'); const doc = await fromUuid(uuid); const actor = doc?.documentName === 'Actor' ? doc : doc?.documentName === 'Token' ? doc.actor : null; if (!actor) throw new Error(`Target ${uuid} is not an Actor or a Token with an actor`); if (seen.has(actor.uuid)) continue; seen.add(actor.uuid); actors.push(actor); } const sys = game.system.id; const isEffOrCond = d => d?.type === 'effect' || d?.type === 'condition'; const origin = message.getFlag(sys, 'origin'); if (isEffOrCond(message.item) || isEffOrCond(origin)) throw new Error('Message is for an effect/condition; copy that item with create-document instead'); let originUuid = typeof origin?.uuid === 'string' && origin.uuid ? origin.uuid : null; if (originUuid?.startsWith('Actor..')) originUuid = originUuid.replace('Actor..', ''); const fl = message.flavor; const isRecharge = !isNaN(parseInt(message.content)) && (!!fl?.includes('charge') || ['rounds', 'minutes', 'hours', 'days', ''].includes(fl)); const isPlainText = !!message.content?.length && !message.isRoll && Object.keys(message.system ?? {}).length === 0 && !message.content.includes('<div'); if (!message.item && !originUuid && !isRecharge && !isPlainText) throw new Error('The module offers no Extempore Effect for this message (no item, origin, recharge roll or plain text)'); let item = message.item ?? null; if (originUuid) item = await fromUuid(originUuid); if (isEffOrCond(item)) throw new Error('Message is for an effect/condition; copy that item with create-document instead'); if (item && item.description === '' && item.system?.attackEffects?.value?.length > 0) { const slug = item.system.attackEffects.value.filter(s => !['grab', 'knockdown', 'pull', 'push', 'rend'].includes(s))[0]; if (slug) item = item.actor?.items.find(it => it.slug === slug) ?? item; } const notes = message.flags?.[sys]?.context?.notes; if (item?.actor && Array.isArray(notes) && notes.length > 0) { for (const note of notes) { const found = item.actor.synthetics?.rollNotes?.[note?.selector]?.find(x => x.text === note?.text)?.rule?.item; if (found) { item = found; break; } } } let data; let kind; if (item) { data = await api.createEffect(item); kind = 'item'; } else if (isRecharge) { data = api.createEffectFromRechargeRoll(message); kind = 'recharge'; } else if (isPlainText) { data = api.createEffectFromPureTextMessage(message); kind = 'text'; } else { if (origin?.type === 'consumable' && typeof origin.uuid === 'string') { const parts = origin.uuid.replace(origin.actor + '.', '').split('.'); if (parts.length === 2 && parts[0] === 'Item') { const prefix = sys === 'pf2e' ? 'Compendium.pf2e.equipment-srd.Item.' : 'Compendium.sf2e.equipment.Item.'; item = await fromUuid(prefix + parts[1]); } } if (item) { data = await api.createEffect(item); kind = 'compendium-item'; } else { data = api.createEffectFromItemlessMessage(message); kind = 'itemless'; } } if (args.secret !== undefined) data.system.unidentified = args.secret; const created = []; for (const actor of actors) { const [eff] = await actor.createEmbeddedDocuments('Item', [foundry.utils.deepClone(data)]); created.push({ actor: actor.name, uuid: eff?.uuid ?? null }); } return { kind, name: data.name, duration: data.system.duration, unidentified: !!data.system.unidentified, created }; } },
  },
  // ---- pf2e-hud (https://github.com/reonZ/pf2e-hud at tag 2.57.1 (commit c1c925a75315e5)
  "pf2e-hud": {
    // Stance detection lives only in the module: stance trait plus a self-effect, with special cases for Gorilla Pound (a replacer) and the Dread and Inspiring Marshal auras. The generic tools cannot reproduce it reliably. utils.getStances(actor) and utils.canUseStances(actor) exist in 2.57.1.
    "list-stances": { description: "List the stances PF2e HUD detects for a creature (stance-trait actions/feats with a self-effect, plus its Gorilla Pound and Marshal special cases), whether each is active, and whether stances can be toggled now (the actor needs an active token in combat).", args: { actor: "Actor UUID or Token UUID of a creature" }, changes: false, run: async (args) => { const api = game.hud?.api?.utils; if (!api?.getStances || !api?.canUseStances) throw new Error("PF2e HUD API (game.hud.api) not available; is pf2e-hud active?"); if (typeof args?.actor !== "string" || !args.actor.trim()) throw new Error("actor (Actor or Token UUID) is required"); const doc = await fromUuid(args.actor.trim()); const actor = doc instanceof Actor ? doc : doc?.actor; if (!(actor instanceof Actor)) throw new Error(`No actor found for ${args.actor}`); if (!actor.isOfType("creature")) throw new Error(`${actor.name} is not a creature`); const stances = api.getStances(actor) ?? []; return { actor: actor.name, canToggle: api.canUseStances(actor), stances: stances.map((s) => ({ label: s.label, effectUUID: s.effectUUID, itemId: s.item?.id ?? null, active: actor.itemTypes.effect.some((e) => e.sourceId === s.effectUUID) })) }; } },
    // One call to utils.toggleStance({actor, effectUUID, item}) removes the other stance effects, creates the self-effect with the right source id and posts the action. Doing that with separate create/delete calls is error-prone. The arguments are resolved through getStances, so only a stance the module recognises can be passed.
    "toggle-stance": { description: "Toggle a stance with PF2e HUD. It deletes the creature's other active stance effects. If the chosen stance was not active, it adds its effect and posts the stance item to chat. If it was the only active stance, it removes it. Works only while the actor has an active token in combat.", args: { actor: "Actor UUID or Token UUID of a creature", effectUUID: "effectUUID of the stance, as returned by list-stances" }, changes: true, run: async (args) => { const api = game.hud?.api?.utils; if (!api?.toggleStance || !api?.getStances || !api?.canUseStances) throw new Error("PF2e HUD API (game.hud.api) not available; is pf2e-hud active?"); if (typeof args?.actor !== "string" || !args.actor.trim()) throw new Error("actor (Actor or Token UUID) is required"); if (typeof args?.effectUUID !== "string" || !args.effectUUID.trim()) throw new Error("effectUUID is required (use list-stances)"); const doc = await fromUuid(args.actor.trim()); const actor = doc instanceof Actor ? doc : doc?.actor; if (!(actor instanceof Actor)) throw new Error(`No actor found for ${args.actor}`); if (!actor.isOfType("creature")) throw new Error(`${actor.name} is not a creature`); if (!api.canUseStances(actor)) throw new Error(`${actor.name} has no active token in combat; PF2e HUD only toggles stances in combat`); const stance = (api.getStances(actor) ?? []).find((s) => s.effectUUID === args.effectUUID.trim()); if (!stance) throw new Error(`No stance with effectUUID ${args.effectUUID} on ${actor.name}`); await api.toggleStance({ actor, effectUUID: stance.effectUUID, item: stance.item }); const active = actor.itemTypes.effect.some((e) => e.sourceId === stance.effectUUID); return { actor: actor.name, stance: stance.label, active }; } },
    // actions.rollRecallKnowledge(actor, alternate?) rolls one d20 across all recall skills and lores and compares the results to the target's identification DCs in a single card. roll-check cannot do this.
    "roll-recall-knowledge": { description: "PF2e HUD Recall Knowledge: rolls one d20 and applies it to the actor's recall skills and lores. If 'statistic' is given, it uses that skill (or lore) plus lores. If the GM has exactly one targeted NPC, it uses that NPC's identification DCs and skills. Posts a chat card that is blind/whispered to GMs unless pf2e's metagame secretChecks setting is on.", args: { actor: "Actor UUID or Token UUID of a creature", statistic: "optional skill or lore slug the actor has, e.g. 'arcana' or 'dragon-lore'" }, changes: true, run: async (args) => { const api = game.hud?.api?.actions; if (!api?.rollRecallKnowledge) throw new Error("PF2e HUD API (game.hud.api) not available; is pf2e-hud active?"); if (typeof args?.actor !== "string" || !args.actor.trim()) throw new Error("actor (Actor or Token UUID) is required"); const doc = await fromUuid(args.actor.trim()); const actor = doc instanceof Actor ? doc : doc?.actor; if (!(actor instanceof Actor)) throw new Error(`No actor found for ${args.actor}`); if (!actor.isOfType("creature")) throw new Error(`${actor.name} is not a creature`); let alternate = null; if (args.statistic !== undefined && args.statistic !== null && args.statistic !== "") { if (typeof args.statistic !== "string" || !/^[a-z0-9-]+$/.test(args.statistic)) throw new Error("statistic must be a lowercase skill or lore slug like 'arcana'"); alternate = actor.skills?.[args.statistic] ?? null; if (!alternate) throw new Error(`${actor.name} has no skill or lore '${args.statistic}'`); } const targets = Array.from(game.user.targets); const target = targets.length === 1 && targets[0].actor?.isOfType("npc") ? targets[0].actor.name : null; await api.rollRecallKnowledge(actor, alternate); return { actor: actor.name, statistic: alternate?.slug ?? null, targetNpc: target }; } },
    // actions.rollGroupPerception() produces a single secret Perception summary for the group, with Search detected, whispered to the GM. The generic tools would need one roll-check per actor and give no combined card.
    "roll-group-perception": { description: "PF2e HUD Roll Group Perception: rolls Perception for the GM's selected creature tokens, or for all party members if none are selected. Marks characters who have Search as their exploration activity. Posts one card whispered to GMs; the individual rolls are not posted.", args: {}, changes: true, run: async (args) => { const api = game.hud?.api?.actions; if (!api?.rollGroupPerception) throw new Error("PF2e HUD API (game.hud.api) not available; is pf2e-hud active?"); if (!game.user.isGM) throw new Error("Only a GM can roll group perception"); if (!canvas?.ready || !canvas.tokens) throw new Error("The GM's canvas is not loaded"); const selected = canvas.tokens.controlled.filter((t) => t.actor?.isOfType("creature")).length; const partyCount = game.actors.party?.members.filter((a) => a.isOfType("creature")).length ?? 0; const count = selected || partyCount; if (!count) throw new Error("No creature tokens selected and no party members to roll for"); await api.rollGroupPerception(); return { usedSelection: selected > 0, creatures: count }; } },
    // actions.randomPick(event?) does the module's random PC pick in one step: it uses the party or the selection, targets and pans to the token, and posts the card. It reads only event?.ctrlKey, so {ctrlKey:true} gives the whisper behaviour. The command checks for candidates up front because the module only shows a warning when there are none.
    "random-pick": { description: "PF2e HUD Pick Random Target: rolls 1dN over the GM's selected player-owned or party creature tokens, or over all party members if none are selected. On the GM's client it targets the picked token (clearing other targets) and pans to it. Posts the result to chat: public, or whispered to GMs if whisper=true.", args: { whisper: "optional boolean; true whispers the result to GMs" }, changes: true, run: async (args) => { const api = game.hud?.api?.actions; if (!api?.randomPick) throw new Error("PF2e HUD API (game.hud.api) not available; is pf2e-hud active?"); if (!game.user.isGM) throw new Error("Only a GM can pick a random target"); if (!canvas?.ready || !canvas.tokens) throw new Error("The GM's canvas is not loaded"); if (args?.whisper !== undefined && typeof args.whisper !== "boolean") throw new Error("whisper must be a boolean"); const members = game.actors.party?.members ?? []; const selected = canvas.tokens.controlled.filter((t) => t.actor?.isOfType("creature") && (t.actor.hasPlayerOwner || members.includes(t.actor))).length; const partyCount = members.filter((a) => a.isOfType("creature")).length; const candidates = selected || partyCount; if (!candidates) throw new Error("No eligible selected tokens and no party members to pick from"); await api.randomPick(args?.whisper ? { ctrlKey: true } : undefined); return { whispered: !!args?.whisper, candidates, usedSelection: selected > 0, gmTargets: Array.from(game.user.targets).map((t) => t.name) }; } },
  },
  // ---- pf2e-jb2a-macros (Tag 2.20.3 (commit 72eeff403eb9721a7bd6a3d265b5a98fb257cd92). This mat)
  "pf2e-jb2a-macros": {
    // The generic tools cannot compute the Update diff, because it compares the shipped autorec.json with AA's seven aaAutorec-* menus using the module's own metaData-version and blacklist rules. This command lets the assistant tell the GM, before they click Update, exactly what will be added, changed or deleted, including which edited entries the blacklist will remove. It calls the module's exposed cla
    "preview-autorec-update": {
      description: "Read-only preview of what PF2e Animations' Animations Update menu would add, update, delete, keep as custom, or remove as blacklisted in Automated Animations' Autorecognition menus. Does not apply anything.",
      args: { limit: "optional max labels returned per list (integer 1-200, default 50)" },
      changes: false,
      run: async (args = {}) => {
        if (!game.modules.get("pf2e-jb2a-macros")?.active) throw new Error("pf2e-jb2a-macros is not active");
        if (!game.modules.get("autoanimations")?.active) throw new Error("autoanimations (Automated Animations) is not active");
        const Cls = window.autorecUpdateFormApplication;
        if (typeof Cls !== "function" || typeof Cls.prototype?.settings !== "function") throw new Error("autorecUpdateFormApplication.settings not found; module version may differ");
        let limit = 50;
        if (args.limit !== undefined && args.limit !== null) {
          limit = Number(args.limit);
          if (!Number.isInteger(limit) || limit < 1 || limit > 200) throw new Error("limit must be an integer 1-200");
        }
        const r = await new Cls().settings();
        const clean = (list) => (Array.isArray(list) ? list : []).map((s) => String(s).replace(/<[^>]*>/g, "").trim());
        const pack = (list) => { const c = clean(list); return { count: c.length, labels: c.slice(0, limit) }; };
        const added = pack(r.missingEntriesList), updated = pack(r.updatedEntriesList), deleted = pack(r.removedEntriesList), customKept = pack(r.customEntriesList), blacklistedRemoved = pack(r.blacklistEntriesList);
        return {
          updateButtonShown: [added, updated, deleted, customKept, blacklistedRemoved].some((l) => l.count > 0),
          added, updated, deleted, customKept, blacklistedRemoved,
          customNotInPreset: { count: clean(r.customNewEntriesList).length }
        };
      }
    },
  },
  // ---- pf2e-modifiers-matter (Tag 1.16.9 (commit 67917bb76cbf51972c720b74d4ff808cd3f374f7). module.j)
  "pf2e-modifiers-matter": {
    // The generic tools only return raw flavor and flags, so the assistant would have to re-implement the ignore lists and significance maths itself. This uses the module's own getSignificantModifiersOfMessage (present in 1.16.9, one ChatMessage argument). It is read-only, takes a UUID or a bare ID, and validates its input.
    "explain-message": { description: "Recompute which roll/DC modifiers mattered on one pf2e/sf2e check chat message using Modifiers Matter's window.pf2eMm.getSignificantModifiersOfMessage. DC modifiers and settings are read as they are NOW, not at roll time; cardHighlighted says whether the saved card shows highlights.", args: { message: "ChatMessage UUID (ChatMessage.abc123) or bare message ID" }, changes: false, run: async (args) => { const api = window.pf2eMm; if (!api || typeof api.getSignificantModifiersOfMessage !== 'function') throw new Error('pf2e-modifiers-matter API (window.pf2eMm) not available; is the module active?'); const raw = typeof args?.message === 'string' ? args.message.trim() : ''; if (!raw || raw.length > 200) throw new Error('message must be a non-empty ChatMessage UUID or message ID'); const uuid = raw.includes('.') ? raw : `ChatMessage.${raw}`; const msg = await fromUuid(uuid); if (!msg || msg.documentName !== 'ChatMessage') throw new Error(`No ChatMessage found for ${raw}`); const flavor = typeof msg.flavor === 'string' ? msg.flavor : ''; const cardHighlighted = /pf2emm-is-(ESSENTIAL|HELPFUL|HARMFUL|DETRIMENTAL)/.test(flavor); const f = msg.flags?.pf2e ?? msg.flags?.sf2e; if (!f?.modifiers || !f?.context?.dc || !f?.context?.actor) return { uuid: msg.uuid, eligible: false, reason: 'not a pf2e check with modifiers, a DC and an actor', cardHighlighted, significant: [] }; if (f.context.type === 'flat-check') return { uuid: msg.uuid, eligible: false, reason: 'flat check (module skips these)', cardHighlighted, significant: [] }; let mods; try { mods = api.getSignificantModifiersOfMessage(msg); } catch (e) { throw new Error(`Modifiers Matter could not evaluate this message: ${e.message}`); } return { uuid: msg.uuid, eligible: true, speaker: msg.speaker?.alias ?? null, dc: f.context.dc.value ?? f.context.dc.parent?.dc?.value ?? null, dcSlug: f.context.dc.slug ?? f.context.dc.parent?.slug ?? null, total: msg.rolls?.[0]?.total ?? null, cardHighlighted, significant: (mods ?? []).slice(0, 30).map(m => ({ appliedTo: m.appliedTo, name: m.name, value: m.value, significance: m.significance, sourceUuid: m.sourceUuid ?? null })) }; } },
    // No tool lists chat messages, so without this the assistant cannot find a message ID or answer 'what mattered this fight' without asking the GM. It is read-only, the limit is bounded, results are small, and it calls only the module's getSignificantModifiersOfMessage.
    "recent-significant": { description: "Scan the most recent chat messages and list pf2e/sf2e checks where Modifiers Matter finds modifiers that changed the outcome (recomputed now), or whose saved card shows highlights. Returns message UUIDs.", args: { limit: "how many recent messages to scan, integer 1-100 (default 20)" }, changes: false, run: async (args) => { const api = window.pf2eMm; if (!api || typeof api.getSignificantModifiersOfMessage !== 'function') throw new Error('pf2e-modifiers-matter API (window.pf2eMm) not available; is the module active?'); const limit = (args?.limit === undefined || args?.limit === null || args?.limit === '') ? 20 : Number(args.limit); if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new Error('limit must be an integer between 1 and 100'); const msgs = game.messages.contents.slice(-limit); const out = []; let errors = 0; for (const msg of msgs) { const f = msg.flags?.pf2e ?? msg.flags?.sf2e; if (!f?.modifiers || !f?.context?.dc || !f?.context?.actor || f.context.type === 'flat-check') continue; const flavor = typeof msg.flavor === 'string' ? msg.flavor : ''; const cardHighlighted = /pf2emm-is-(ESSENTIAL|HELPFUL|HARMFUL|DETRIMENTAL)/.test(flavor); let mods = []; try { mods = api.getSignificantModifiersOfMessage(msg) ?? []; } catch (e) { errors++; } if (!mods.length && !cardHighlighted) continue; out.push({ uuid: msg.uuid, speaker: msg.speaker?.alias ?? null, cardHighlighted, significant: mods.slice(0, 10).map(m => ({ appliedTo: m.appliedTo, name: m.name, value: m.value, significance: m.significance })) }); } return { scanned: msgs.length, matches: out.length, errors, messages: out.slice(-25) }; } },
  },
  // ---- pf2e-toolbelt (I read tag 3.62.0 (commit 7baa0de95536399135772ba3aa80ec4f9acffffc) of)
  "pf2e-toolbelt": {
    // Returns the module's own must-draw/must-discard result (count variant, hero or mythic points). Reading the raw flag cannot give that.
    "hero-actions-status": {
      description: "PF2e Toolbelt Hero Actions: list a character's hero actions and whether it must draw or discard.",
      args: { actor: "Actor UUID of a character" },
      changes: false,
      run: async (args) => {
        const api = game.toolbelt?.api?.heroActions;
        if (!api) throw new Error("PF2e Toolbelt Hero Actions API is not available");
        if (typeof args?.actor !== "string" || !args.actor) throw new Error("actor must be an Actor UUID string");
        const actor = await fromUuid(args.actor);
        if (!(actor instanceof Actor) || actor.type !== "character") throw new Error("actor must resolve to a character Actor");
        const data = api.getHeroActionsTemplateData(actor);
        return {
          actor: actor.name,
          enabled: !!game.settings.get("pf2e-toolbelt", "heroActions.enabled"),
          countVariant: !!api.usesCountVariant(),
          actions: api.getHeroActions(actor).map((a) => ({ name: a.name, uuid: a.uuid })),
          mustDraw: !!data?.mustDraw,
          mustDiscard: !!data?.mustDiscard,
          difference: data?.diff ?? 0,
        };
      },
    },
    // The draw rolls the configured deck table (respecting replacement and drawn results), applies the count variant and posts the module's chat message. Generic flag writes would skip the table and the message.
    "draw-hero-actions": {
      description: "PF2e Toolbelt Hero Actions: draw hero actions from the deck table for a character (as the sheet's Draw button). Posts the draw to chat.",
      args: { actor: "Actor UUID of a character" },
      changes: true,
      run: async (args) => {
        const api = game.toolbelt?.api?.heroActions;
        if (!api) throw new Error("PF2e Toolbelt Hero Actions API is not available");
        if (!game.settings.get("pf2e-toolbelt", "heroActions.enabled")) throw new Error("Hero Actions is disabled (setting heroActions.enabled)");
        if (typeof args?.actor !== "string" || !args.actor) throw new Error("actor must be an Actor UUID string");
        const actor = await fromUuid(args.actor);
        if (!(actor instanceof Actor) || actor.type !== "character") throw new Error("actor must resolve to a character Actor");
        const data = api.getHeroActionsTemplateData(actor);
        if (!api.usesCountVariant() && !data?.mustDraw) throw new Error(`${actor.name} has nothing to draw: the hand already matches the hero/mythic points`);
        const key = (list) => list.map((a) => a.uuid).join("|");
        const before = key(api.getHeroActions(actor));
        await api.drawHeroActions(actor);
        for (let i = 0; i < 12 && key(api.getHeroActions(actor)) === before; i++) {
          await new Promise((resolve) => setTimeout(resolve, 250));
        }
        const actions = api.getHeroActions(actor);
        return { actor: actor.name, changed: key(actions) !== before, actions: actions.map((a) => ({ name: a.name, uuid: a.uuid })) };
      },
    },
    // Spends the hero or mythic point and removes the action in one update, then posts the action's journal text to chat. That is the module's own use workflow, which a generic update cannot reproduce.
    "use-hero-action": {
      description: "PF2e Toolbelt Hero Actions: use one of a character's hero actions (spends 1 hero/mythic point, removes the action, posts its text to chat).",
      args: { actor: "Actor UUID of a character", action: "UUID or exact name of a hero action the character holds" },
      changes: true,
      run: async (args) => {
        const api = game.toolbelt?.api?.heroActions;
        if (!api) throw new Error("PF2e Toolbelt Hero Actions API is not available");
        if (!game.settings.get("pf2e-toolbelt", "heroActions.enabled")) throw new Error("Hero Actions is disabled (setting heroActions.enabled)");
        if (typeof args?.actor !== "string" || !args.actor) throw new Error("actor must be an Actor UUID string");
        if (typeof args?.action !== "string" || !args.action.trim()) throw new Error("action must be a hero action UUID or exact name");
        const actor = await fromUuid(args.actor);
        if (!(actor instanceof Actor) || actor.type !== "character") throw new Error("actor must resolve to a character Actor");
        const wanted = args.action.trim();
        const held = api.getHeroActions(actor);
        const match = held.find((a) => a.uuid === wanted) ?? held.find((a) => a.name.toLowerCase() === wanted.toLowerCase());
        if (!match) throw new Error(`${actor.name} does not hold that hero action. Held: ${held.map((a) => a.name).join(", ") || "none"}`);
        const copies = (list) => list.filter((a) => a.uuid === match.uuid).length;
        const before = copies(held);
        await api.useHeroAction(actor, match.uuid);
        const after = api.getHeroActions(actor);
        if (copies(after) >= before) throw new Error("The module did not use the action (not enough hero/mythic points, or the action's journal text is missing)");
        return { actor: actor.name, used: match.name, remaining: after.map((a) => a.name) };
      },
    },
    // The module's discard, with its chat message. A direct flag write would discard silently.
    "discard-hero-actions": {
      description: "PF2e Toolbelt Hero Actions: discard hero actions from a character (posts the module's discard message).",
      args: { actor: "Actor UUID of a character", actions: "array of hero action UUIDs or exact names held by the character" },
      changes: true,
      run: async (args) => {
        const api = game.toolbelt?.api?.heroActions;
        if (!api) throw new Error("PF2e Toolbelt Hero Actions API is not available");
        if (!game.settings.get("pf2e-toolbelt", "heroActions.enabled")) throw new Error("Hero Actions is disabled (setting heroActions.enabled)");
        if (typeof args?.actor !== "string" || !args.actor) throw new Error("actor must be an Actor UUID string");
        if (!Array.isArray(args?.actions) || args.actions.length === 0 || args.actions.length > 20) throw new Error("actions must be a non-empty array (max 20)");
        const actor = await fromUuid(args.actor);
        if (!(actor instanceof Actor) || actor.type !== "character") throw new Error("actor must resolve to a character Actor");
        const held = api.getHeroActions(actor);
        const uuids = args.actions.map((v) => {
          if (typeof v !== "string" || !v.trim()) throw new Error("each action must be a non-empty string");
          const w = v.trim();
          const m = held.find((a) => a.uuid === w) ?? held.find((a) => a.name.toLowerCase() === w.toLowerCase());
          if (!m) throw new Error(`${actor.name} does not hold: ${w}`);
          return m.uuid;
        });
        await api.discardHeroActions(actor, uuids);
        return { actor: actor.name, discarded: uuids.length, remaining: api.getHeroActions(actor).map((a) => a.name) };
      },
    },
    // Cover is computed on the fly from 3D wall/level intersection and creature hitboxes and is never stored. The generic tools cannot answer 'does X have cover from Y'.
    "calculate-cover": {
      description: "PF2e Toolbelt Auto Cover: compute wall and creature cover between two tokens on the scene the GM is viewing (read-only).",
      args: { origin: "Token UUID of the attacker/observer", target: "Token UUID of the target" },
      changes: false,
      run: async (args) => {
        const api = game.toolbelt?.api?.autoCover;
        if (!api) throw new Error("PF2e Toolbelt Auto Cover API is not available");
        for (const k of ["origin", "target"]) {
          if (typeof args?.[k] !== "string" || !args[k]) throw new Error(`${k} must be a Token UUID string`);
        }
        const origin = await fromUuid(args.origin);
        const target = await fromUuid(args.target);
        if (!(origin instanceof TokenDocument) || !(target instanceof TokenDocument)) throw new Error("origin and target must resolve to Token documents");
        if (origin === target) throw new Error("origin and target must be different tokens");
        if (!canvas.ready || origin.parent !== canvas.scene || target.parent !== canvas.scene) throw new Error("Both tokens must be on the scene the GM is currently viewing");
        const mode = game.settings.get("pf2e-toolbelt", "autoCover.coverEnabled");
        const out = (c) => ({ level: c?.level ?? "none", bonus: c?.bonus ?? 0 });
        const wall = api.calculateWallCover(origin, target);
        const creature = api.calculateCreatureCover(origin, target);
        const automatic = mode === "disabled" || mode === "manual" ? null : out(api.calculateCover(origin, target));
        return { mode, origin: origin.name, target: target.name, wall: out(wall), creature: out(creature), automatic };
      },
    },
    // Droppeth creates the loot actor, moves the item, and places a sized token with module flags and light that later trigger cleanup. Copying this with create-document would not get the flags and cleanup right.
    "droppeth-item": {
      description: "PF2e Toolbelt Droppeth: drop a physical item on the GM's current scene at x,y. Creates a temporary loot actor (folder __Droppeth) and token. An item owned by an actor is moved out of that inventory; a world or compendium item is copied whole.",
      args: { item: "Item UUID of a physical item (owned, world or compendium)", x: "scene x in pixels", y: "scene y in pixels", quantity: "optional, owned items only: whole number from 1 to the stack size, default 1" },
      changes: true,
      run: async (args) => {
        const api = game.toolbelt?.api?.droppeth;
        if (!api) throw new Error("PF2e Toolbelt Droppeth API is not available");
        if (!game.settings.get("pf2e-toolbelt", "droppeth.enabled")) throw new Error("Droppeth is disabled (setting droppeth.enabled)");
        if (!canvas.ready || !canvas.scene) throw new Error("The GM has no scene open");
        if (typeof args?.item !== "string" || !args.item) throw new Error("item must be an Item UUID string");
        const item = await fromUuid(args.item);
        if (!(item instanceof Item) || !item.isOfType?.("physical")) throw new Error("item must resolve to a physical Item");
        const x = Number(args.x);
        const y = Number(args.y);
        if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error("x and y must be numbers");
        if (!canvas.dimensions.rect.contains(x, y)) throw new Error("x,y is outside the scene area");
        const owned = !!item.actor && !item.pack;
        let quantity = 1;
        if (args.quantity !== undefined && args.quantity !== null) {
          quantity = Number(args.quantity);
          if (!Number.isInteger(quantity) || quantity < 1) throw new Error("quantity must be a whole number >= 1");
          if (!owned && quantity !== 1) throw new Error("quantity applies only to an item owned by an actor; a world or compendium item is dropped whole");
          if (owned && quantity > item.quantity) throw new Error(`quantity cannot exceed the stack size (${item.quantity})`);
        }
        await api.droppethRequest({ item, x, y, quantity });
        return { requested: true, item: item.name, quantity: owned ? quantity : "whole item", scene: canvas.scene.name, x, y };
      },
    },
    // The buy filters are compendium-browser filter models that only the module can evaluate. The command answers 'what would this merchant pay for these items' without starting a trade.
    "merchant-buy-quote": {
      description: "PF2e Toolbelt Better Merchant: run a merchant's buy filters against owned items and report what it would pay for each whole stack (read-only).",
      args: { merchant: "Actor UUID of a loot actor using the Merchant sheet", items: "array of Item UUIDs of identified physical items owned by a character, NPC, vehicle or party" },
      changes: false,
      run: async (args) => {
        const api = game.toolbelt?.api?.betterMerchant;
        if (!api) throw new Error("PF2e Toolbelt Better Merchant API is not available");
        if (!game.settings.get("pf2e-toolbelt", "betterMerchant.enabled")) throw new Error("Better Merchant is disabled (setting betterMerchant.enabled)");
        if (typeof args?.merchant !== "string" || !args.merchant) throw new Error("merchant must be an Actor UUID string");
        const merchant = await fromUuid(args.merchant);
        if (!(merchant instanceof Actor) || merchant.type !== "loot" || !merchant.isMerchant) throw new Error("merchant must resolve to a loot actor with the Merchant sheet");
        if (!Array.isArray(args?.items) || args.items.length === 0 || args.items.length > 100) throw new Error("items must be a non-empty array of Item UUIDs (max 100)");
        const items = [];
        for (const u of args.items) {
          if (typeof u !== "string" || !u) throw new Error("each item must be an Item UUID string");
          const it = await fromUuid(u);
          if (!(it instanceof Item)) throw new Error(`Not an Item: ${u}`);
          items.push(it);
        }
        const results = api.testItemsForMerchant(merchant, items);
        const accepted = new Set(results.map((r) => r.item.uuid));
        return {
          merchant: merchant.name,
          offers: results.map((r) => ({ item: r.item.name, uuid: r.item.uuid, quantity: r.item.quantity, price: String(r.buyPrice), copper: r.buyPrice?.copperValue ?? null })),
          refused: items.filter((i) => !accepted.has(i.uuid)).map((i) => i.name),
        };
      },
    },
    // Starting a session writes two hidden world settings that must stay consistent: a new id with its start time in sessions, then the current session. The API does both.
    "start-roll-session": {
      description: "PF2e Toolbelt Roll Tracker: start a new roll-tracking session.",
      args: {},
      changes: true,
      run: async () => {
        const api = game.toolbelt?.api?.rollTracker;
        if (!api) throw new Error("PF2e Toolbelt Roll Tracker API is not available");
        if (!game.settings.get("pf2e-toolbelt", "rollTracker.enabled")) throw new Error("Roll Tracker is disabled (setting rollTracker.enabled)");
        await api.startSession();
        return { session: game.settings.get("pf2e-toolbelt", "rollTracker.session") ?? null };
      },
    },
    // Pairs with start-roll-session and uses the module's own end-session logic instead of clearing the hidden setting directly.
    "end-roll-session": {
      description: "PF2e Toolbelt Roll Tracker: end the current roll-tracking session.",
      args: {},
      changes: true,
      run: async () => {
        const api = game.toolbelt?.api?.rollTracker;
        if (!api) throw new Error("PF2e Toolbelt Roll Tracker API is not available");
        const current = game.settings.get("pf2e-toolbelt", "rollTracker.session");
        if (!current) throw new Error("No roll-tracking session is running");
        await api.endSession();
        return { ended: current };
      },
    },
    // Records are spread across every user's user-scope setting. Only the GM-side API can prune them all, and passing a number skips the date dialog.
    "delete-roll-records": {
      description: "PF2e Toolbelt Roll Tracker: permanently delete every user's roll records, and the session and encounter entries, older than the end of the day N days ago. Also ends the current session. Cannot be undone.",
      args: { days: "whole number of days to keep (0 = delete everything up to the end of today)" },
      changes: true,
      run: async (args) => {
        const api = game.toolbelt?.api?.rollTracker;
        if (!api) throw new Error("PF2e Toolbelt Roll Tracker API is not available");
        const days = Number(args?.days);
        if (!Number.isInteger(days) || days < 0 || days > 3650) throw new Error("days must be a whole number between 0 and 3650");
        await api.deleteRecords(days);
        return { days, deleted: true };
      },
    },
  },
  // ---- sequencer (Tag 4.3.2 (commit dc0f3dc0502ec4dfddb0c0e93c675ee46bb856ea, 2026-12-03)
  "sequencer": {
    // Running effects are client-side objects, not documents, so no generic tool can see them. Sequencer.EffectManager.getEffects(filter) exists in 4.3.2 with name/object filters. It also covers non-persistent effects.
    "list-effects": { description: "List Sequencer effects currently running on the scene the GM is viewing, optionally filtered by effect name (wildcards * allowed) or by the placeable they are played on (their source).", args: { name: "optional effect name from .name(), * wildcards allowed", objectUuid: "optional UUID of a token/tile/template/drawing/region on the viewed scene" }, changes: false, run: async (args) => { if (!canvas?.scene) throw new Error("The GM is not viewing a scene."); const filter = {}; if (args?.name !== undefined && args?.name !== null) { if (typeof args.name !== "string" || !args.name.trim() || args.name.length > 100) throw new Error("name must be a non-empty string (max 100 chars)."); filter.name = args.name.trim(); } if (args?.objectUuid !== undefined && args?.objectUuid !== null) { if (typeof args.objectUuid !== "string") throw new Error("objectUuid must be a UUID string."); const doc = await fromUuid(args.objectUuid); if (!doc) throw new Error(`No document found for ${args.objectUuid}.`); if (doc.parent?.id !== canvas.scene.id) throw new Error("That document is not on the scene the GM is viewing."); filter.object = doc; } const effects = Sequencer.EffectManager.getEffects(filter); const str = (v) => (typeof v === "string" ? v : null); return { sceneId: canvas.scene.id, count: effects.length, effects: effects.slice(0, 50).map((e) => ({ id: e.id, name: str(e.data?.name), file: str(e.data?.file), source: str(e.data?.source), target: str(e.data?.target), attached: !!e.data?.attachTo?.active, persist: !!e.data?.persist, origin: str(e.data?.origin), moduleName: str(e.data?.moduleName), creator: game.users.get(e.data?.creatorUserId)?.name ?? str(e.data?.creatorUserId) })) }; } },
    // No document exists for a running effect, so generic tools cannot end one, and editing the journal does not clear what is on screen. In 4.3.2, endEffects(filter, push) and endAllEffects(sceneId, push) end the effect on every client and remove its stored flags (_endManyEffects -> flagManager.removeFlags). The filter object is rebuilt for each call because _validateFilters mutates it.
    "end-effects": { description: "End Sequencer effects on the scene the GM is viewing (this also removes their stored persistence). Give effectIds, name and/or objectUuid, or all: true to end every effect on that scene.", args: { effectIds: "optional array of effect ids from list-effects", name: "optional effect name, * wildcards allowed", objectUuid: "optional UUID of the token/tile the effects are on", all: "true to end every effect on the viewed scene (only when no other filter is given)" }, changes: true, run: async (args) => { if (!canvas?.scene) throw new Error("The GM is not viewing a scene."); const sceneId = canvas.scene.id; const hasIds = args?.effectIds !== undefined && args?.effectIds !== null; const hasName = args?.name !== undefined && args?.name !== null; const hasObj = args?.objectUuid !== undefined && args?.objectUuid !== null; if (args?.all === true) { if (hasIds || hasName || hasObj) throw new Error("Use all: true on its own, without other filters."); const before = Sequencer.EffectManager.getEffects({}).length; await Sequencer.EffectManager.endAllEffects(sceneId); return { sceneId, ended: before }; } if (!hasIds && !hasName && !hasObj) throw new Error("Give effectIds, name or objectUuid (or all: true)."); let doc = null; if (hasObj) { if (typeof args.objectUuid !== "string") throw new Error("objectUuid must be a UUID string."); doc = await fromUuid(args.objectUuid); if (!doc) throw new Error(`No document found for ${args.objectUuid}.`); if (doc.parent?.id !== sceneId) throw new Error("That document is not on the scene the GM is viewing."); } let ids = null; if (hasIds) { if (!Array.isArray(args.effectIds) || !args.effectIds.length || args.effectIds.length > 100 || !args.effectIds.every((i) => typeof i === "string" && /^[A-Za-z0-9]{1,32}$/.test(i))) throw new Error("effectIds must be a non-empty array of effect id strings."); ids = args.effectIds; } if (hasName && (typeof args.name !== "string" || !args.name.trim() || args.name.length > 100)) throw new Error("name must be a non-empty string (max 100 chars)."); const makeFilter = () => { const f = {}; if (ids) f.effects = [...ids]; if (hasName) f.name = args.name.trim(); if (doc) f.object = doc; return f; }; const matched = Sequencer.EffectManager.getEffects(makeFilter()).map((e) => ({ id: e.id, name: e.data?.name ?? null })); if (!matched.length) return { sceneId, ended: 0, effects: [] }; await Sequencer.EffectManager.endEffects(makeFilter()); return { sceneId, ended: matched.length, effects: matched.slice(0, 50) }; } },
    // The assistant cannot run macros, and creating a document never makes Sequencer draw anything. This command is the only safe way to play a visual. Every builder method it uses exists in 4.3.2 with these arguments: Sequence({moduleName}), effect(), file, atLocation/attachTo (location/effect), stretchTo(target, {attachTo}), scale, scaleToObject(number), belowTokens, name, persist, duration (section.j
    "play-effect": { description: "Play a Sequencer effect (a Sequencer Database path such as jb2a.healing_generic.200px.blue, or a file path) on a token/tile on the scene the GM is viewing, for all players. Optionally stretch it to a target, attach it, scale it, or make it persistent.", args: { file: "Sequencer Database path or a relative file path (.webm/.webp/.png/.jpg/.gif/.mp4/.svg)", sourceUuid: "UUID of the token/tile/template/drawing on the viewed scene", targetUuid: "optional UUID of a placeable on the same scene to stretch the effect to", attach: "optional boolean: follow the source (and the target if stretching)", persist: "optional boolean: keep the effect until it is ended", name: "optional name (letters, digits, _ . -) for ending it later", scale: "optional number 0.05-10", scaleToObject: "optional number 0.1-10, scales to the source's size (ignored with targetUuid)", belowTokens: "optional boolean", duration: "optional ms 100-600000 (non-persistent only)" }, changes: true, run: async (args) => { if (!canvas?.scene) throw new Error("The GM is not viewing a scene."); const sceneId = canvas.scene.id; const file = typeof args?.file === "string" ? args.file.trim() : ""; if (!file || file.length > 300) throw new Error("file must be a non-empty string (max 300 chars)."); if (file.includes("://") || file.includes("..") || file.startsWith("/")) throw new Error("file must be a database path or a relative Foundry data path."); const isPath = file.includes("/"); if (isPath) { if (!/\.(webm|webp|png|jpe?g|gif|mp4|svg|apng|avif)$/i.test(file)) throw new Error("file path must end in a supported image/video extension."); } else { if (!/^[A-Za-z0-9_.\-]+$/.test(file)) throw new Error("Database paths may only contain letters, digits, _ . -"); if (!Sequencer.Database.entryExists(file)) throw new Error(`Sequencer Database has no entry '${file}'. Use search-database first.`); } const resolvePlaceable = async (uuid, label) => { if (typeof uuid !== "string") throw new Error(`${label} must be a UUID string.`); const doc = await fromUuid(uuid); if (!doc) throw new Error(`No document found for ${uuid}.`); if (doc.parent?.id !== sceneId) throw new Error(`${label} is not on the scene the GM is viewing.`); if (!doc.object) throw new Error(`${label} is not drawn on the canvas.`); return doc; }; const src = await resolvePlaceable(args?.sourceUuid, "sourceUuid"); const tgt = (args?.targetUuid !== undefined && args?.targetUuid !== null) ? await resolvePlaceable(args.targetUuid, "targetUuid") : null; const num = (v, lo, hi, label) => { if (v === undefined || v === null) return null; if (typeof v !== "number" || !Number.isFinite(v) || v < lo || v > hi) throw new Error(`${label} must be a number between ${lo} and ${hi}.`); return v; }; const scale = num(args?.scale, 0.05, 10, "scale"); const sto = num(args?.scaleToObject, 0.1, 10, "scaleToObject"); const duration = num(args?.duration, 100, 600000, "duration"); let name = null; if (args?.name !== undefined && args?.name !== null) { if (typeof args.name !== "string" || !/^[A-Za-z0-9_.\-]{1,64}$/.test(args.name)) throw new Error("name must be 1-64 chars of letters, digits, _ . -"); name = args.name; } for (const k of ["attach", "persist", "belowTokens"]) { if (args?.[k] !== undefined && args?.[k] !== null && typeof args[k] !== "boolean") throw new Error(`${k} must be a boolean.`); } const attach = args?.attach === true; const persist = args?.persist === true; const seq = new Sequence({ moduleName: "fvtt-pf2e-assistant" }); const eff = seq.effect().file(file); if (attach) eff.attachTo(src.object); else eff.atLocation(src.object); if (tgt) eff.stretchTo(tgt.object, { attachTo: attach }); if (sto !== null && !tgt) eff.scaleToObject(sto); else if (scale !== null) eff.scale(scale); if (args?.belowTokens === true) eff.belowTokens(); if (name) eff.name(name); if (persist) eff.persist(); else if (duration !== null) eff.duration(duration); seq.play().catch((err) => console.error("fvtt-pf2e-assistant | play-effect", err)); return { played: true, sequenceId: seq.id, file, source: src.uuid, target: tgt?.uuid ?? null, persist, name }; } },
    // The Sequencer Database exists only in browser memory. Database.searchFor(inPath) in 4.3.2 returns the next path layer under a prefix, or falls back to a multi-word regex match over public entries. Without it the assistant cannot find valid jb2a.* paths for play-effect.
    "search-database": { description: "Search the Sequencer Database for registered effect/sound paths (from JB2A and other asset modules). Pass a dot-path prefix such as 'jb2a.healing' or free text such as 'fire bolt'.", args: { query: "dot-path prefix or space-separated words, 2-100 chars" }, changes: false, run: async (args) => { const q = typeof args?.query === "string" ? args.query.trim() : ""; if (q.length < 2 || q.length > 100) throw new Error("query must be 2-100 characters."); const res = Sequencer.Database.searchFor(q); const list = Array.isArray(res) ? res.filter((r) => typeof r === "string") : []; return { query: q, total: list.length, results: list.slice(0, 50) }; } },
    // Motions live in Sequencer's in-memory MOTION_REGISTRY plus the journal flags. In 4.3.2, MotionManager.endMotions(target, options, push) accepts a uuid string or null (null with a name ends matching motions on every placeable) and options {sceneId, name, settle}. It pushes to the other clients, removes the persistence flags, and returns the count it ended on this client.
    "end-motions": { description: "End Sequencer motions (visual flying/bobbing/tint motions) on the scene the GM is viewing, on one placeable or by name, or all of them with all: true.", args: { objectUuid: "optional UUID of the token/tile/drawing on the viewed scene", name: "optional motion name from .name()", settle: "optional ms 0-10000 to ease back instead of snapping", all: "true to end every motion on the viewed scene (only without objectUuid/name)" }, changes: true, run: async (args) => { if (!canvas?.scene) throw new Error("The GM is not viewing a scene."); const sceneId = canvas.scene.id; const hasObj = args?.objectUuid !== undefined && args?.objectUuid !== null; const hasName = args?.name !== undefined && args?.name !== null; if (args?.all === true && (hasObj || hasName)) throw new Error("Use all: true on its own."); if (args?.all !== true && !hasObj && !hasName) throw new Error("Give objectUuid or name (or all: true)."); let settle = 0; if (args?.settle !== undefined && args?.settle !== null) { if (typeof args.settle !== "number" || !Number.isFinite(args.settle) || args.settle < 0 || args.settle > 10000) throw new Error("settle must be a number of ms between 0 and 10000."); settle = args.settle; } const opts = { settle, sceneId }; if (hasName) { if (typeof args.name !== "string" || !args.name.trim() || args.name.length > 100) throw new Error("name must be a non-empty string."); opts.name = args.name.trim(); } let uuid = null; if (hasObj) { if (typeof args.objectUuid !== "string") throw new Error("objectUuid must be a UUID string."); const doc = await fromUuid(args.objectUuid); if (!doc) throw new Error(`No document found for ${args.objectUuid}.`); if (doc.parent?.id !== sceneId) throw new Error("That document is not on the scene the GM is viewing."); uuid = doc.uuid; } const ended = await Sequencer.MotionManager.endMotions(uuid, opts); return { sceneId, ended: typeof ended === "number" ? ended : null }; } },
  },
  // ---- tagger (Git tag 1.6.0 (commit b15870d91a8f8e2c65ad419856120785412a292e), which)
  "tagger": {
    // The generic tools have no tag search. Doing it by hand means calling list-placeables for 9 placeable types and get-document-raw for every object, and searching all scenes that way is impractical. This uses Tagger's own matcher (anchoring, * wildcard, matchAny/matchExactly/caseInsensitive, allScenes), so results match what macros and MATT Tagger targets hit for normal tag names. Escaping the other 
    "find-by-tag": {
      description: "Read-only. Runs Tagger.getByTag and lists matching placeables (tokens, tiles, walls, lights, sounds, templates, drawings, notes, regions). Matching: a tag must match the whole stored tag, case-sensitive unless caseInsensitive; * is a wildcard; all tags are required unless matchAny. Unlike a macro, other regex characters (. + ? ( ) [ ] etc.) are matched literally.",
      args: {
        tags: "tag string (comma-separated) or array of tag strings, 1-20 tags, each at most 100 characters",
        matchAny: "optional boolean: object needs any one of the tags",
        matchExactly: "optional boolean: object has exactly these tags and no others",
        caseInsensitive: "optional boolean",
        allScenes: "optional boolean: search every scene",
        scene: "optional scene id, UUID or name (default: scene on the GM's canvas); ignored with allScenes",
        limit: "optional max results, 1-500, default 100"
      },
      changes: false,
      run: async (args = {}) => {
        const T = globalThis.Tagger;
        if (!game.modules.get("tagger")?.active || !T) throw new Error("Tagger is not active");
        if (!args || typeof args !== "object") throw new Error("args must be an object");
        let tags = args.tags;
        if (typeof tags === "string") tags = tags.split(",");
        if (!Array.isArray(tags)) throw new Error("tags must be a string or an array of strings");
        tags = tags.map(t => {
          if (typeof t !== "string") throw new Error("each tag must be a string");
          return t.trim();
        }).filter(Boolean);
        if (tags.length < 1 || tags.length > 20) throw new Error("give between 1 and 20 tags");
        if (tags.some(t => t.length > 100)) throw new Error("each tag must be at most 100 characters");
        if (tags.some(t => (t.match(/\*/g) ?? []).length > 5)) throw new Error("at most 5 * wildcards per tag");
        // Escape regex characters except *, so a tag cannot inject a regex pattern; Tagger then anchors it and expands *.
        const escaped = tags.map(t => t.replace(/[.+?^${}()|[\]\\\/]/g, "\\$&"));
        const opts = {};
        for (const k of ["matchAny", "matchExactly", "caseInsensitive", "allScenes"]) {
          if (args[k] === undefined) continue;
          if (typeof args[k] !== "boolean") throw new Error(`${k} must be true or false`);
          opts[k] = args[k];
        }
        if (opts.matchAny && opts.matchExactly) throw new Error("matchAny and matchExactly cannot both be true");
        const limit = args.limit === undefined ? 100 : Number(args.limit);
        if (!Number.isInteger(limit) || limit < 1 || limit > 500) throw new Error("limit must be an integer from 1 to 500");
        if (!opts.allScenes) {
          if (args.scene !== undefined) {
            if (typeof args.scene !== "string" || !args.scene.trim()) throw new Error("scene must be a scene id, UUID or name");
            const key = args.scene.trim();
            let scene = game.scenes.get(key);
            if (!scene && key.startsWith("Scene.")) scene = await fromUuid(key);
            if (!scene) scene = game.scenes.getName(key);
            if (!scene || scene.documentName !== "Scene") throw new Error(`Scene not found: ${key}`);
            opts.sceneId = scene.id;
          } else if (!canvas?.scene) {
            throw new Error("No scene is on the GM's canvas; pass scene or allScenes");
          } else {
            opts.sceneId = canvas.scene.id;
          }
        }
        const raw = T.getByTag(escaped, opts);
        const list = opts.allScenes ? Object.values(raw).flat() : raw;
        const results = list.slice(0, limit).map(d => ({
          uuid: d.uuid,
          type: d.documentName,
          scene: d.parent?.name ?? null,
          name: d.name ?? d.text ?? null,
          tags: T.getTags(d)
        }));
        return { count: list.length, truncated: list.length > limit, results };
      }
    },
    // Tag rules only run when a document is created, so a {#} or {id} written later with update-document stays literal. This runs Tagger's own numbering: the lowest free number among matching tags on the canvas scene, applied object by object so several objects get consecutive numbers. Without it the assistant has to work out numbers by hand from every placeable's flags.
    "apply-tag-rules": {
      description: "Runs Tagger.applyTagRules on placeables of the scene on the GM's canvas: in their existing tags, turns {#} into the lowest free number for that tag pattern on the scene and {id} into a random id (objects in one call with the same {id} tag at the same position share one id), then saves each object. Returns the new tags.",
      args: { uuids: "array of 1-50 placeable UUIDs (Token, Tile, Drawing, Wall, AmbientLight, AmbientSound, MeasuredTemplate, Note, Region) on the scene currently on the GM's canvas; each must have a tag containing {#} or {id}" },
      changes: true,
      run: async (args = {}) => {
        const T = globalThis.Tagger;
        if (!game.modules.get("tagger")?.active || !T) throw new Error("Tagger is not active");
        if (!args || typeof args !== "object") throw new Error("args must be an object");
        const uuids = args.uuids;
        if (!Array.isArray(uuids) || uuids.length < 1 || uuids.length > 50) throw new Error("uuids must be an array of 1-50 UUID strings");
        const scene = canvas?.scene;
        if (!scene) throw new Error("No scene is on the GM's canvas; {#} numbering counts that scene");
        const allowed = new Set(["Token", "Tile", "Drawing", "Wall", "AmbientLight", "AmbientSound", "MeasuredTemplate", "Note", "Region"]);
        const docs = [];
        const seen = new Set();
        for (const u of uuids) {
          if (typeof u !== "string" || !u.trim()) throw new Error("each uuid must be a non-empty string");
          const d = await fromUuid(u.trim());
          if (!d) throw new Error(`Document not found: ${u}`);
          if (!allowed.has(d.documentName)) throw new Error(`${u} is a ${d.documentName}, not a taggable placeable`);
          if (d.parent?.id !== scene.id) throw new Error(`${u} is not on the scene on the GM's canvas (${scene.name})`);
          if (seen.has(d.uuid)) continue;
          const tags = T.getTags(d);
          if (!tags.some(t => t.includes("{#}") || t.includes("{id}"))) throw new Error(`${u} has no tag containing {#} or {id}`);
          // Tagger builds the {#} lookup regex from the tag without escaping; refuse tags that would break it.
          const bad = tags.find(t => t.includes("{#}") && /[.+?^$()|[\]\\*]/.test(t));
          if (bad) throw new Error(`${u}: tag "${bad}" mixes {#} with regex characters; rename it with update-document instead`);
          seen.add(d.uuid);
          docs.push(d);
        }
        await T.applyTagRules(docs);
        return { scene: scene.name, updated: docs.map(d => ({ uuid: d.uuid, tags: T.getTags(d) })) };
      }
    },
  },
  // ---- xdy-pf2e-workbench (I read tag v7.7.5 (there is no tag "7.7.5"), commit e38d2ad09e1d0d01a8)
  "xdy-pf2e-workbench": {
    // The module's trait-based name generator reads many settings: traits, size, rarity, elite/weak, blocklist, prefix/postfix tables, number or word properties and the original-name flag. Generic tools cannot reproduce it. The command calls the real API game.PF2eWorkbench.doMystificationFromToken(tokenId, active). In that call, active means 'currently mystified, so demystify', which is why the command 
    "mystify-token": { description: "Mystify (mystify=true) or demystify (mystify=false) an NPC token with PF2e Workbench's own trait-based naming settings. The token must be on the active scene and the GM must be viewing that scene. Party members and excluded actor types are skipped by the module. Name prefix/postfix settings may draw from a roll table.", args: { token: "Token UUID, e.g. Scene.abc.Token.def", mystify: "boolean: true to mystify, false to demystify" }, changes: true, run: async (args) => { const api = game.PF2eWorkbench; if (!api || typeof api.doMystificationFromToken !== "function") throw new Error("PF2e Workbench API (game.PF2eWorkbench) is not available"); if (!game.user?.isGM) throw new Error("Only a GM can mystify tokens"); if (typeof args?.token !== "string" || !args.token.trim()) throw new Error("token must be a Token UUID string"); if (typeof args.mystify !== "boolean") throw new Error("mystify must be boolean true (mystify) or false (demystify)"); const doc = await fromUuid(args.token); if (!doc || doc.documentName !== "Token") throw new Error(`No Token found for ${args.token}`); const scene = doc.parent; if (!scene || scene.id !== game.scenes.current?.id) throw new Error("Token must be on the active scene"); if (canvas?.scene?.id !== scene.id) throw new Error("The GM must be viewing the active scene for Workbench mystification to work"); if (!doc.actor) throw new Error("Token has no actor"); if (doc.actor.hasPlayerOwner) throw new Error("Refusing to mystify a player-owned token"); const protoName = doc.actor.prototypeToken?.name ?? ""; const isMystified = (doc.name ?? "").indexOf(protoName) < 0; if (isMystified === args.mystify) return { token: doc.uuid, name: doc.name, changed: false, note: args.mystify ? "already mystified" : "already demystified" }; const actorId = doc.actor.id; const beforeNames = new Map(scene.tokens.filter((t) => t.actor?.id === actorId).map((t) => [t.id, t.name])); const before = doc.name; await api.doMystificationFromToken(doc.id, !args.mystify); const after = scene.tokens.get(doc.id)?.name ?? null; const renamed = scene.tokens.filter((t) => beforeNames.has(t.id) && beforeNames.get(t.id) !== t.name).length; return { token: doc.uuid, before, after, changed: before !== after, tokensRenamed: renamed }; } },
    // The scaler recalculates level, attribute modifiers, AC, saves, perception, skills, HP, resistances, weaknesses, strikes, and the DCs and damage in item descriptions from the module's tables. Generic updates cannot reproduce that safely. The command calls the real API game.PF2eWorkbench.scaleNPCToLevelFromActor(actorId, newLevel), which does game.actors.get(actorId). It refuses cases where the modu
    "scale-npc": { description: "Run PF2e Workbench's NPC scaler: create a scaled copy of a world NPC at the given level in the Actor folder 'Level N' (inside 'cr-scaler' if that folder exists), or update an existing same-named world actor in a folder named 'Level N'. The source actor is not modified.", args: { actor: "World NPC Actor UUID, e.g. Actor.abc", level: "Target level, integer -1..24" }, changes: true, run: async (args) => { const api = game.PF2eWorkbench; if (!api || typeof api.scaleNPCToLevelFromActor !== "function") throw new Error("PF2e Workbench API (game.PF2eWorkbench) is not available"); if (!game.user?.isGM) throw new Error("Only a GM can scale NPCs"); if (typeof args?.actor !== "string" || !args.actor.trim()) throw new Error("actor must be an Actor UUID string"); const level = Number(args.level); if (!Number.isInteger(level) || level < -1 || level > 24) throw new Error("level must be an integer from -1 to 24"); const actor = await fromUuid(args.actor); if (!actor || actor.documentName !== "Actor") throw new Error(`No Actor found for ${args.actor}`); if (actor.pack || actor.isToken || game.actors.get(actor.id) !== actor) throw new Error("Use a world actor (Actor.<id>), not a token or compendium actor"); if (actor.type !== "npc") throw new Error("Only npc actors can be scaled"); const folderName = `Level ${level}`; if (actor.folder?.name === folderName) throw new Error(`Actor is already in a folder named '${folderName}'; the scaler would overwrite it in place. Move it first.`); const root = game.folders.getName("cr-scaler"); if (root && root.type !== "Actor") throw new Error("A non-Actor folder named 'cr-scaler' exists; the scaler would fail. Rename it first."); const target = root ? root.getSubfolders().find((f) => f.name === folderName) : game.folders.getName(folderName); if (target && target.type !== "Actor") throw new Error(`A non-Actor folder named '${folderName}' exists; the scaler would try to put the actor in it. Rename it first.`); await api.scaleNPCToLevelFromActor(actor.id, level); const copy = game.actors.find((a) => a.id !== actor.id && a.name === actor.name && a.folder?.name === folderName); return { source: actor.uuid, level, copy: copy ? { uuid: copy.uuid, name: copy.name, folder: copy.folder?.name ?? null, level: copy.level } : null, note: copy ? undefined : "no scaled copy found after the call" }; } },
    // Generic tools could set system.identification.status, but the module also writes pf2e's generated unidentified data (getMystifiedData('unidentified')) and applies its rarity and level threshold rules, with optional party-level offsets. The command calls the real API game.PF2eWorkbench.mystifyNpcItemsByRarity(actor) with the defaults (usingPartyLevel from the setting, thresholds from the settings).
    "mystify-npc-items": { description: "Mark an NPC's identified, non-temporary magical/alchemical physical items as unidentified using PF2e Workbench's per-rarity threshold settings (mystifyThreshold*Pl or *Abs). Does nothing while the thresholds in use are '999' (the default).", args: { actor: "NPC Actor UUID or Token UUID (for an unlinked token's actor)" }, changes: true, run: async (args) => { const api = game.PF2eWorkbench; if (!api || typeof api.mystifyNpcItemsByRarity !== "function") throw new Error("PF2e Workbench API (game.PF2eWorkbench) is not available"); if (!game.user?.isGM) throw new Error("Only a GM can mystify NPC items"); if (typeof args?.actor !== "string" || !args.actor.trim()) throw new Error("actor must be an Actor or Token UUID string"); let doc = await fromUuid(args.actor); if (doc?.documentName === "Token") doc = doc.actor; if (!doc || doc.documentName !== "Actor") throw new Error(`No Actor found for ${args.actor}`); if (doc.pack) throw new Error("Compendium actors are not supported"); if (doc.type !== "npc") throw new Error("Only npc actors are supported"); const unidentified = () => doc.items.filter((i) => i.isOfType?.("physical") && !i.isIdentified).length; const before = unidentified(); await api.mystifyNpcItemsByRarity(doc); const after = unidentified(); const n = after - before; return { actor: doc.uuid, name: doc.name, newlyUnidentified: n, note: n === 0 ? "nothing qualified; check the mystifyThreshold* settings in use (default '999' = never)" : undefined }; } },
  },
};


/** Commands for modules that are active in this world. */
export function availableCommands(moduleId) {
  const out = [];
  for (const [module, commands] of Object.entries(MODULE_COMMANDS)) {
    if (moduleId && module !== moduleId) continue;
    if (!game.modules.get(module)?.active) continue;
    for (const [command, def] of Object.entries(commands)) {
      out.push({ module, command, description: def.description, args: def.args ?? {}, changes: Boolean(def.changes) });
    }
  }
  return out;
}
