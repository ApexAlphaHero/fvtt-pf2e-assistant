// Foundry tool handlers, called by name from the fvtt-pf2e-assistant container.
//
// Every handler runs in the GM's browser with the GM's permissions. Names and
// input schemas must match container/src/tools.js.

import { MODULE_ID } from "./constants.js";
import { confirmChange } from "./confirm.js";
import { MODULE_COMMANDS, availableCommands } from "./module-commands.js";

const MAX_TEXT = 12000;
const SECRET_KEY = /(token|secret|password|passwd|api[-_]?key|apikey|credential)/i;
/** Documents Claude may never create, change or delete. */
const PROTECTED_DOCUMENTS = new Set(["User", "Setting"]);
const DEGREES = ["critical failure", "failure", "success", "critical success"];

// ---------------------------------------------------------------- helpers

/** Plain text from Foundry/pf2e HTML, without running any of it. */
function plainText(html, max = MAX_TEXT) {
  if (!html) return "";
  const withLabels = String(html)
    // @UUID[...]{Label}, @Check[...]{Label}, @Damage[...]{Label} -> Label
    .replace(/@\w+\[[^\]]*\]\{([^}]*)\}/g, "$1")
    // [[/act grapple]]{Athletics} -> Athletics; [[/r 2d6]] -> 2d6
    .replace(/\[\[\/\w+\s+[^\]]*\]\]\{([^}]*)\}/g, "$1")
    .replace(/\[\[\/\w+\s+([^\]]*)\]\]/g, "$1")
    // @Check[fortitude|dc:20] -> "fortitude|dc:20" check
    .replace(/@Check\[([^\]]*)\]/g, "$1 check")
    .replace(/@\w+\[([^\]]*)\]/g, "$1")
    .replace(/<\/(p|div|li|h\d|tr)>/gi, "$&\n")
    .replace(/<br\s*\/?>/gi, "\n");
  // DOMParser builds an inert document: no scripts or event handlers run.
  const doc = new DOMParser().parseFromString(withLabels, "text/html");
  const text = (doc.body.textContent ?? "").replace(/\n{3,}/g, "\n\n").trim();
  return text.length > max ? `${text.slice(0, max)}… [truncated]` : text;
}

function gmIds() {
  return game.users.filter((u) => u.isGM).map((u) => u.id);
}

/** Find one actor by UUID, id, or exact name (world actors, then tokens on the scene). */
async function resolveActor(ref) {
  if (!ref) throw new Error("No actor given.");
  if (ref.includes(".")) {
    const doc = await fromUuid(ref);
    const actor = doc?.documentName === "Token" ? doc.actor : doc;
    if (actor?.documentName === "Actor") return actor;
    throw new Error(`No actor at UUID ${ref}.`);
  }
  const byId = game.actors.get(ref);
  if (byId) return byId;

  const needle = ref.toLowerCase();
  const world = game.actors.filter((a) => a.name.toLowerCase() === needle);
  if (world.length === 1) return world[0];

  // Unlinked tokens on the current scene (e.g. "Goblin Warrior 2").
  const tokens = (canvas?.tokens?.placeables ?? []).filter(
    (t) => t.name?.toLowerCase() === needle && t.actor
  );
  if (world.length === 0 && tokens.length === 1) return tokens[0].actor;

  const candidates = [
    ...world.map((a) => `${a.name} (${a.uuid})`),
    ...tokens.map((t) => `${t.name} token (${t.actor.uuid})`),
  ];
  if (candidates.length) {
    throw new Error(`"${ref}" matches several actors; use a UUID: ${candidates.join(", ")}`);
  }
  throw new Error(`No actor named "${ref}". Use find-actors to search.`);
}

function mod(n) {
  return typeof n === "number" ? (n >= 0 ? `+${n}` : `${n}`) : n;
}

function conditionsOf(actor) {
  const list = actor.conditions?.active ?? actor.itemTypes?.condition ?? [];
  return list.map((c) => (c.value ? `${c.slug} ${c.value}` : c.slug));
}

function actorSummary(actor, includeItems) {
  const sys = actor.system ?? {};
  const attrs = sys.attributes ?? {};
  const out = {
    uuid: actor.uuid,
    id: actor.id,
    name: actor.name,
    type: actor.type,
    level: actor.level,
    traits: [...(actor.traits ?? [])],
    rarity: sys.traits?.rarity,
    size: sys.traits?.size?.value,
  };

  if (attrs.hp) out.hp = { value: attrs.hp.value, max: attrs.hp.max, temp: attrs.hp.temp || 0 };
  const ac = actor.armorClass?.value ?? attrs.ac?.value;
  if (ac !== undefined) out.ac = ac;

  if (actor.perception) out.perception = mod(actor.perception.mod);
  if (actor.saves) {
    out.saves = Object.fromEntries(
      Object.entries(actor.saves).map(([slug, s]) => [slug, mod(s.mod)])
    );
  }
  if (actor.skills) {
    out.skills = Object.fromEntries(
      Object.values(actor.skills)
        .filter((s) => s.proficient || actor.type !== "character")
        .map((s) => [s.slug, mod(s.mod)])
    );
  }
  // pf2e 7+: system.movement.speeds.<type>.value (0 = none); older: attributes.speed.
  const movement = sys.movement?.speeds;
  if (movement) {
    out.speeds = {};
    for (const [type, s] of Object.entries(movement)) {
      if (type !== "travel" && s?.value > 0) out.speeds[type] = s.value;
    }
  } else if (attrs.speed) {
    out.speeds = { land: attrs.speed.total ?? attrs.speed.value };
    for (const s of attrs.speed.otherSpeeds ?? []) out.speeds[s.type] = s.total ?? s.value;
  }
  if (attrs.immunities?.length) out.immunities = attrs.immunities.map((i) => i.label ?? i.type);
  if (attrs.weaknesses?.length) out.weaknesses = attrs.weaknesses.map((w) => w.label ?? `${w.type} ${w.value}`);
  if (attrs.resistances?.length) out.resistances = attrs.resistances.map((r) => r.label ?? `${r.type} ${r.value}`);

  out.conditions = conditionsOf(actor);

  const strikes = sys.actions ?? [];
  if (strikes.length) {
    out.strikes = strikes
      .filter((s) => s.type === "strike")
      .map((s) => ({
        name: s.label,
        attack: s.variants?.map((v) => v.label).join(" / "),
        // PCs carry weapon traits in weaponTraits; NPC strikes have them in traits.
        traits: [
          ...new Set([...(s.traits ?? []), ...(s.weaponTraits ?? [])].map((t) => t.name ?? t)),
        ].filter((t) => t !== "attack"),
      }));
  }

  const entries = actor.itemTypes?.spellcastingEntry ?? [];
  if (entries.length) {
    out.spellcasting = entries.map((e) => ({
      name: e.name,
      tradition: e.system?.tradition?.value,
      dc: e.statistic?.dc?.value,
      attack: mod(e.statistic?.mod),
      spells: (actor.itemTypes.spell ?? [])
        .filter((sp) => sp.system?.location?.value === e.id)
        .map((sp) => `${sp.name} (${sp.isCantrip ? "cantrip" : `rank ${sp.rank ?? sp.system?.level?.value}`})`),
    }));
  }

  if (includeItems !== false) {
    const skip = new Set(["condition", "spell", "spellcastingEntry", "lore"]);
    out.items = {};
    for (const item of actor.items) {
      if (skip.has(item.type)) continue;
      (out.items[item.type] ??= []).push(item.name);
    }
  }
  return out;
}

function itemSummary(item) {
  const sys = item.system ?? {};
  return {
    uuid: item.uuid,
    name: item.name,
    type: item.type,
    level: sys.level?.value,
    rarity: sys.traits?.rarity,
    traits: sys.traits?.value ?? [],
    actions: sys.actions?.value ?? sys.actionType?.value,
    price: sys.price?.value,
    source: sys.publication?.title,
    description: plainText(sys.description?.value),
  };
}

function pageText(page) {
  if (page.type === "text") return plainText(page.text?.content);
  return `[${page.type} page]`;
}

/** Resolve a check name to a pf2e Statistic. */
function statisticFor(actor, check) {
  const slug = check.toLowerCase().trim().replace(/\s+/g, "-");
  const stat =
    (slug === "perception" ? actor.perception : null) ??
    actor.saves?.[slug] ??
    actor.skills?.[slug] ??
    actor.getStatistic?.(slug);
  if (stat) return stat;
  const known = ["perception", ...Object.keys(actor.saves ?? {}), ...Object.keys(actor.skills ?? {})];
  throw new Error(`${actor.name} has no "${check}" check. Known: ${known.join(", ")}`);
}


// ---------------------------------------------------------------- round 2 helpers

/** JSON size of a value, for outlines of data too large to return. */
function sizeOf(value) {
  try {
    return JSON.stringify(value)?.length ?? 0;
  } catch {
    return -1;
  }
}

/** A short outline of an object or array: each key with its JSON size. */
function outline(value) {
  if (Array.isArray(value)) {
    return value.slice(0, 200).map((v, i) => ({ path: String(i), name: v?.name, type: v?.type, chars: sizeOf(v) }));
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, sizeOf(v)]));
  }
  return value;
}

async function resolveDoc(uuid) {
  const doc = await fromUuid(uuid);
  if (!doc) throw new Error(`Nothing found at ${uuid}.`);
  return doc;
}

function assertEditable(doc) {
  if (PROTECTED_DOCUMENTS.has(doc.documentName)) {
    throw new Error(`${doc.documentName} documents cannot be changed by the assistant.`);
  }
  if (doc.pack) {
    const pack = game.packs.get(doc.pack);
    if (pack?.locked) throw new Error(`${doc.uuid} is in a locked compendium (${doc.pack}).`);
  }
}

function denied() {
  return new Error("The GM declined this change.");
}

function sceneFor(ref) {
  if (!ref) {
    if (!canvas?.scene) throw new Error("The GM is not viewing a scene; pass scene.");
    return canvas.scene;
  }
  const byUuid = ref.includes(".") ? fromUuidSync(ref) : null;
  const scene =
    (byUuid?.documentName === "Scene" ? byUuid : null) ??
    game.scenes.get(ref) ??
    game.scenes.find((s) => s.name.toLowerCase() === ref.toLowerCase());
  if (!scene) throw new Error(`No scene "${ref}".`);
  return scene;
}

/** Collection name on a Scene for "tiles", "Tile", "walls", "Wall", … */
function placeableCollection(scene, type) {
  const embedded = scene.constructor.metadata.embedded ?? {};
  const wanted = type.toLowerCase();
  for (const [documentName, collection] of Object.entries(embedded)) {
    if (documentName.toLowerCase() === wanted || collection.toLowerCase() === wanted) return collection;
  }
  throw new Error(`Scenes have no "${type}". Available: ${Object.values(embedded).join(", ")}`);
}

function placeableLabel(doc) {
  return (
    doc.name ||
    doc.text ||
    doc.label ||
    doc.path ||
    doc.texture?.src?.split("/").pop() ||
    doc.entry?.name ||
    null
  );
}

function placeableSummary(doc) {
  const out = { uuid: doc.uuid, id: doc.id, label: placeableLabel(doc) };
  if (doc.x !== undefined) Object.assign(out, { x: Math.round(doc.x), y: Math.round(doc.y) });
  if (doc.width !== undefined) Object.assign(out, { width: doc.width, height: doc.height });
  if (doc.elevation) out.elevation = doc.elevation;
  if (doc.hidden) out.hidden = true;
  if (doc.documentName === "Wall") {
    out.c = doc.c;
    if (doc.door) Object.assign(out, { door: doc.door, doorState: doc.ds });
  }
  if (doc.documentName === "Region") out.behaviors = doc.behaviors?.map((b) => b.type) ?? [];
  const flags = Object.keys(doc.flags ?? {});
  if (flags.length) out.flags = flags;
  return out;
}

// ---------------------------------------------------------------- handlers

/**
 * Dungeon Draw's built-in themes (dungeon-draw 5.0.0, MIT, (c) Matthew McGlincy):
 * what each changes from the default drawing config.
 */
const DD_TEX = "modules/dungeon-draw/assets/textures/";
const DD_THEMES = {
  default: {},
  arcPavement: { doorColor: "#111111", floorTexture: `${DD_TEX}Arc_Pavement_001_basecolor.jpg`, invisibleWallThickness: 10, wallColor: "#111111", wallThickness: 12 },
  basicBlack: { doorColor: "#0D0D0D", doorFillOpacity: 0, exteriorShadowOpacity: 0, interiorShadowOpacity: 0, invisibleWallColor: "#0D0D0D", floorColor: "#FFFFFF", sceneBackgroundColor: "#0D0D0D", sceneGridOpacity: 1, secretDoorSColor: "#0D0D0D", wallColor: "#0D0D0D" },
  cavern: { doorColor: "#2B2D2F", invisibleWallThickness: 10, floorTexture: `${DD_TEX}Stylized_Stone_Floor_002_bw.jpg`, wallColor: "#2B2D2F", wallThickness: 12 },
  checkerboard: { doorFillColor: "#C2BFB0", floorTexture: `${DD_TEX}sci_fi_texture_150_by_llexandro_d939vk9.png`, invisibleWallFillColor: "#C2BFB0", invisibleWallThickness: 8, secretDoorSColor: "#C2BFB0", wallThickness: 10 },
  cobblestone: { doorColor: "#222222", doorFillColor: "#FFFFFF", floorTexture: `${DD_TEX}Cobblestone_001_COLOR.jpg`, invisibleWallColor: "#222222", invisibleWallFillColor: "#FFFFFF", invisibleWallThickness: 10, secretDoorSColor: "#FFFFFF", wallColor: "#222222", wallThickness: 12 },
  dirt: { doorColor: "#1a1714", doorFillColor: "#8d7862", floorTexture: `${DD_TEX}Ground_Dirt_007_basecolor.jpg`, invisibleWallColor: "#1a1714", invisibleWallFillColor: "#8d7862", invisibleWallThickness: 8, secretDoorSColor: "#8d7862", wallColor: "#1a1714", wallThickness: 10 },
  dungeonSquares: { doorColor: "#111111", floorTexture: `${DD_TEX}outdoor+stone+tiles+pavement.jpg`, invisibleWallColor: "#111111", invisibleWallThickness: 10, wallColor: "#111111", wallThickness: 12 },
  grass: { doorColor: "#72471d", doorFillColor: "#eee8c1", floorTexture: `${DD_TEX}Grass_001_COLOR.jpg`, invisibleWallColor: "#72471d", invisibleWallFillColor: "#eee8c1", invisibleWallThickness: 10, secretDoorSColor: "#eee8c1", wallColor: "#72471d", wallThickness: 10 },
  groovyCarpet: { doorColor: "#2B2D2F", floorTexture: `${DD_TEX}Fabric_Rug_006_basecolor.jpg`, invisibleWallColor: "#2B2D2F", invisibleWallThickness: 10, wallColor: "#2B2D2F", wallThickness: 12 },
  hexagon: { doorColor: "#282828", doorFillColor: "#D1BD8A", floorTexture: `${DD_TEX}Rocks_Hexagons_002_basecolor.jpg`, invisibleWallColor: "#282828", invisibleWallFillColor: "#D1BD8A", invisibleWallThickness: 10, secretDoorSColor: "#D1BD8A", wallColor: "#282828", wallThickness: 12 },
  marble: { doorColor: "#686882", floorTexture: `${DD_TEX}Marble_Tiles_001_basecolor.jpg`, invisibleWallColor: "#686882", wallColor: "#686882" },
  metalGrid: { doorColor: "#27251A", doorFillColor: "#AAAAAA", floorTexture: `${DD_TEX}Sci-fi_Floor_002_basecolor.jpg`, invisibleWallColor: "#27251A", invisibleWallFillColor: "#AAAAAA", secretDoorSColor: "#AAAAAA", wallColor: "#27251A" },
  metalSquares: { doorFillColor: "#C0C0C0", floorTexture: `${DD_TEX}sci_fi_texture_212_by_llexandro_dcuxgum.png`, invisibleWallFillColor: "#C0C0C0", secretDoorSColor: "#C0C0C0" },
  moldvayBlue: { doorColor: "#3A9FF2", doorFillOpacity: 0, doorThickness: 35, exteriorShadowOpacity: 0, floorColor: "#FFFFFF", interiorShadowOpacity: 0, invisibleWallColor: "#3A9FF2", invisibleWallFillOpacity: 0, sceneBackgroundColor: "#3A9FF2", sceneGridColor: "#3A9FF2", sceneGridOpacity: 1, secretDoorSColor: "#3A9FF2", wallColor: "#3A9FF2" },
  neonBlueprint: { doorColor: "#3A9FF2", doorFillOpacity: 0, doorThickness: 35, exteriorShadowColor: "#18495E", floorColor: "#142A3B", interiorShadowColor: "#1B7FAB", invisibleWallColor: "#3A9FF2", invisibleWallFillOpacity: 0, invisibleWallLineThickness: 1, invisibleWallThickness: 6, sceneBackgroundColor: "#171008", sceneGridColor: "#4C89A1", sceneGridOpacity: 1, secretDoorSColor: "#3A9FF2", wallColor: "#63C9E6", wallThickness: 4 },
  ruddyPaper: { doorColor: "#913B55", doorFillColor: "#FADEE6", floorTexture: `${DD_TEX}Paper_Recycled_001_COLOR.jpg`, floorTextureTint: "#F9FAE6", exteriorShadowOpacity: 0, interiorShadowOpacity: 0, invisibleWallColor: "#913B55", invisibleWallFillColor: "#FADEE6", sceneBackgroundColor: "#EBD3BC", sceneGridColor: "#594026", sceneGridOpacity: 1, secretDoorSColor: "#913B55", wallColor: "#9A6D54" },
  water: { doorColor: "#203246", floorTexture: `${DD_TEX}Water_001_COLOR.jpg`, invisibleWallColor: "#203246", invisibleWallLineThickness: 1, invisibleWallThickness: 4, wallColor: "#203246", wallThickness: 5 },
  woodPlanks: { doorColor: "#332211", floorTexture: `${DD_TEX}Old_Wooden_Plank_Seamless_Texture_765.jpg`, invisibleWallColor: "#332211", invisibleWallThickness: 13, wallColor: "#332211", wallTexture: `${DD_TEX}Bark_002_bw.jpg`, wallTextureTint: "#7e5935", wallThickness: 15 },
  xenomorph: { doorColor: "#8AF0F0", doorFillColor: "#255151", doorLineThickness: 5, doorThickness: 20, exteriorShadowColor: "#00838C", floorColor: "#255151", interiorShadowColor: "#00838C", invisibleWallColor: "#8AF0F0", invisibleWallFillColor: "#255151", invisibleWallLineThickness: 1, invisibleWallThickness: 6, sceneBackgroundColor: "#002222", sceneGridColor: "#ffffff", sceneGridOpacity: 1, secretDoorSColor: "#8AF0F0", wallColor: "#8AF0F0" },
};

const HANDLERS = {
  "world-info": () => {
    const combat = game.combat;
    return {
      world: game.world.title,
      worldId: game.world.id,
      system: game.system.id,
      systemVersion: game.system.version,
      foundry: game.version,
      viewedScene: canvas?.scene?.name ?? null,
      activeScene: game.scenes.active?.name ?? null,
      combat: combat
        ? {
            round: combat.round,
            turn: combat.combatant?.name ?? null,
            combatants: combat.turns.map((c) => ({
              name: c.name,
              initiative: c.initiative,
              defeated: c.isDefeated,
              actorUuid: c.actor?.uuid,
            })),
          }
        : null,
      usersOnline: game.users
        .filter((u) => u.active)
        .map((u) => ({ name: u.name, gm: u.isGM, character: u.character?.name ?? null })),
    };
  },

  "list-modules": ({ activeOnly = true }) =>
    [...game.modules.values()]
      .filter((m) => !activeOnly || m.active)
      .map((m) => ({ id: m.id, title: m.title, version: m.version, active: m.active }))
      .sort((a, b) => a.title.localeCompare(b.title)),

  "get-selection": () => {
    const tok = (t) => ({
      token: t.name,
      tokenUuid: t.document.uuid,
      actor: t.actor?.name ?? null,
      actorUuid: t.actor?.uuid ?? null,
      type: t.actor?.type ?? null,
      level: t.actor?.level ?? null,
    });
    return {
      scene: canvas?.scene?.name ?? null,
      selected: (canvas?.tokens?.controlled ?? []).map(tok),
      targeted: [...game.user.targets].map(tok),
    };
  },

  "find-actors": ({ query, type, limit = 25 }) => {
    const needle = query?.toLowerCase();
    return game.actors
      .filter((a) => (!needle || a.name.toLowerCase().includes(needle)) && (!type || a.type === type))
      .slice(0, limit)
      .map((a) => ({ uuid: a.uuid, id: a.id, name: a.name, type: a.type, level: a.level }));
  },

  "get-actor": async ({ actor, includeItems = true }) =>
    actorSummary(await resolveActor(actor), includeItems),

  "search-compendium": async ({ query, documentType, pack, limit = 15 }) => {
    const needle = query.toLowerCase();
    const hits = [];
    for (const p of game.packs) {
      if (pack && p.collection !== pack) continue;
      if (documentType && p.documentName !== documentType) continue;
      if (!p.visible) continue;
      const index = await p.getIndex({
        fields: ["type", "system.level.value", "system.details.level.value"],
      });
      for (const e of index) {
        const name = e.name?.toLowerCase();
        if (!name?.includes(needle)) continue;
        hits.push({
          uuid: e.uuid ?? `Compendium.${p.collection}.${p.documentName}.${e._id}`,
          name: e.name,
          type: e.type,
          level: e.system?.level?.value ?? e.system?.details?.level?.value,
          pack: p.collection,
          rank: name === needle ? 0 : name.startsWith(needle) ? 1 : 2,
        });
      }
    }
    hits.sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name));
    return {
      total: hits.length,
      results: hits.slice(0, limit).map(({ rank, ...h }) => h),
    };
  },

  "get-document": async ({ uuid }) => {
    const doc = await fromUuid(uuid);
    if (!doc) throw new Error(`Nothing found at ${uuid}.`);
    switch (doc.documentName) {
      case "Actor":
        return actorSummary(doc, true);
      case "Item":
        return itemSummary(doc);
      case "JournalEntry":
        return { uuid: doc.uuid, name: doc.name, pages: doc.pages.map((p) => ({ uuid: p.uuid, name: p.name, type: p.type })) };
      case "JournalEntryPage":
        return { uuid: doc.uuid, name: doc.name, text: pageText(doc) };
      case "RollTable":
        return {
          uuid: doc.uuid,
          name: doc.name,
          formula: doc.formula,
          results: doc.results.map((r) => ({
            range: r.range,
            text: plainText(r.description ?? r.text ?? r.name, 500),
          })),
        };
      default:
        return { uuid: doc.uuid, documentName: doc.documentName, name: doc.name, type: doc.type };
    }
  },

  "search-journals": ({ query, limit = 15 }) => {
    const needle = query.toLowerCase();
    const out = [];
    for (const entry of game.journal) {
      const pages = [];
      for (const page of entry.pages) {
        const text = page.type === "text" ? plainText(page.text?.content, 100000) : "";
        const at = text.toLowerCase().indexOf(needle);
        if (page.name.toLowerCase().includes(needle) || at >= 0) {
          pages.push({
            uuid: page.uuid,
            name: page.name,
            snippet: at >= 0 ? text.slice(Math.max(0, at - 80), at + 160).replace(/\s+/g, " ") : undefined,
          });
        }
      }
      if (entry.name.toLowerCase().includes(needle) || pages.length) {
        out.push({ uuid: entry.uuid, name: entry.name, pages: pages.slice(0, 5) });
      }
      if (out.length >= limit) break;
    }
    return out;
  },

  "read-journal": async ({ uuid }) => {
    const doc = await fromUuid(uuid);
    if (doc?.documentName === "JournalEntryPage") return { name: doc.name, text: pageText(doc) };
    if (doc?.documentName !== "JournalEntry") throw new Error(`${uuid} is not a journal entry or page.`);
    let budget = MAX_TEXT * 2;
    const pages = [];
    for (const page of doc.pages.contents.sort((a, b) => a.sort - b.sort)) {
      const text = budget > 0 ? pageText(page).slice(0, budget) : "[not read: length limit; read this page by UUID]";
      budget -= text.length;
      pages.push({ uuid: page.uuid, name: page.name, text });
    }
    return { name: doc.name, pages };
  },

  "post-chat": async ({ content, public: isPublic = false, speaker }) => {
    const actor = speaker ? await resolveActor(speaker) : null;
    const msg = await ChatMessage.create({
      content,
      speaker: actor ? ChatMessage.getSpeaker({ actor }) : ChatMessage.getSpeaker({ alias: "GM Assistant" }),
      whisper: isPublic ? [] : gmIds(),
    });
    return { posted: true, id: msg?.id, whispered: !isPublic };
  },

  "roll-dice": async ({ formula, flavor, blind = true }) => {
    const roll = await new Roll(formula).evaluate();
    await roll.toMessage({ flavor }, { rollMode: blind ? "blindroll" : "publicroll" });
    return { formula: roll.formula, total: roll.total, result: roll.result, blind };
  },

  "roll-check": async ({ actor: ref, check, dc, secret = true }) => {
    const actor = await resolveActor(ref);
    const stat = statisticFor(actor, check);
    const roll = await stat.roll({
      dc: typeof dc === "number" ? { value: dc } : undefined,
      rollMode: secret ? "blindroll" : "publicroll",
      skipDialog: true,
    });
    if (!roll) throw new Error("The roll was cancelled.");
    const degree = roll.degreeOfSuccess ?? roll.options?.degreeOfSuccess;
    return {
      actor: actor.name,
      check: stat.label ?? check,
      modifier: mod(stat.mod),
      d20: roll.dice?.[0]?.total,
      total: roll.total,
      dc: dc ?? null,
      outcome: typeof degree === "number" ? DEGREES[degree] : null,
      secret,
    };
  },

  "set-condition": async ({ actor: ref, condition, value }) => {
    const actor = await resolveActor(ref);
    const slug = condition.toLowerCase().trim().replace(/\s+/g, "-");
    if (value === 0) return HANDLERS["remove-condition"]({ actor: actor.uuid, condition: slug });

    let current = actor.getCondition?.(slug);
    if (!current) {
      await actor.increaseCondition(slug);
      current = actor.getCondition?.(slug);
      if (!current) throw new Error(`"${condition}" is not a pf2e condition, or it could not be applied.`);
    }
    if (typeof value === "number" && current.value !== null && current.value !== value) {
      await current.update({ "system.value.value": value });
      current = actor.getCondition(slug);
    }
    return { actor: actor.name, condition: slug, value: current?.value ?? null, conditions: conditionsOf(actor) };
  },

  "remove-condition": async ({ actor: ref, condition }) => {
    const actor = await resolveActor(ref);
    const slug = condition.toLowerCase().trim().replace(/\s+/g, "-");
    if (!actor.getCondition?.(slug)) {
      return { actor: actor.name, removed: false, note: `${actor.name} does not have ${slug}.`, conditions: conditionsOf(actor) };
    }
    await actor.decreaseCondition(slug, { forceRemove: true });
    return { actor: actor.name, removed: true, conditions: conditionsOf(actor) };
  },

  // ---------------------------------------------------------- round 2

  "get-document-raw": async ({ uuid, path, maxChars = 30000 }) => {
    const doc = await resolveDoc(uuid);
    const data = doc.toObject();
    const value = path ? foundry.utils.getProperty(data, path) : data;
    if (value === undefined) {
      const top = path?.includes(".") ? path.slice(0, path.lastIndexOf(".")) : null;
      const parent = top ? foundry.utils.getProperty(data, top) : data;
      throw new Error(`No data at "${path}". Keys there: ${Object.keys(parent ?? {}).join(", ")}`);
    }
    const json = JSON.stringify(value);
    if (json.length <= maxChars) return { uuid: doc.uuid, path: path ?? null, data: value };
    return {
      uuid: doc.uuid,
      path: path ?? null,
      tooLarge: json.length,
      note: "Too large to return whole. Ask again with a deeper path; sizes are JSON characters.",
      outline: outline(value),
    };
  },

  "list-placeables": ({ type, scene: sceneRef, query, flag, limit = 50 }) => {
    const scene = sceneFor(sceneRef);
    const collection = placeableCollection(scene, type);
    const needle = query?.toLowerCase();
    const docs = scene[collection].contents.filter(
      (d) =>
        (!flag || d.flags?.[flag] !== undefined) &&
        (!needle || (placeableLabel(d) ?? "").toLowerCase().includes(needle))
    );
    return {
      scene: scene.name,
      sceneUuid: scene.uuid,
      collection,
      total: docs.length,
      results: docs.slice(0, limit).map(placeableSummary),
    };
  },

  "update-document": async ({ uuid, changes, reason }, ctx) => {
    const doc = await resolveDoc(uuid);
    assertEditable(doc);
    const keys = Object.keys(changes ?? {});
    if (!keys.length) throw new Error("No changes given.");
    if (keys.some((k) => k === "_id" || k.startsWith("_stats"))) throw new Error("_id and _stats cannot be changed.");
    const label = `${doc.documentName} "${doc.name ?? placeableLabel(doc) ?? doc.id}"`;
    if (!(await confirmChange(`Update ${label}`, reason, { uuid, changes }, ctx.timeoutMs))) throw denied();
    await doc.update(changes);
    const data = doc.toObject();
    return {
      updated: doc.uuid,
      now: Object.fromEntries(
        keys.filter((k) => !k.includes("-=")).map((k) => [k, foundry.utils.getProperty(data, k)])
      ),
    };
  },

  "create-document": async ({ documentName, data, parent: parentUuid, reason }, ctx) => {
    if (PROTECTED_DOCUMENTS.has(documentName)) throw new Error(`${documentName} documents cannot be created by the assistant.`);
    const cls = getDocumentClass(documentName);
    if (!cls) throw new Error(`Unknown document type "${documentName}".`);
    const parent = parentUuid ? await resolveDoc(parentUuid) : null;
    if (parent) assertEditable(parent);
    const where = parent ? ` in ${parent.documentName} "${parent.name ?? parent.id}"` : "";
    const title = `Create ${documentName} "${data?.name ?? data?.text ?? "unnamed"}"${where}`;
    if (!(await confirmChange(title, reason, { documentName, parent: parentUuid ?? null, data }, ctx.timeoutMs))) {
      throw denied();
    }
    const created = parent
      ? (await parent.createEmbeddedDocuments(documentName, [data]))[0]
      : await cls.create(data);
    if (!created) throw new Error("Foundry did not create the document (a module or the system may have blocked it).");
    return { created: created.uuid, name: created.name ?? null };
  },

  "delete-document": async ({ uuid, reason }, ctx) => {
    const doc = await resolveDoc(uuid);
    assertEditable(doc);
    const label = `${doc.documentName} "${doc.name ?? placeableLabel(doc) ?? doc.id}"`;
    if (!(await confirmChange(`Delete ${label}`, reason, { uuid }, ctx.timeoutMs))) throw denied();
    await doc.delete();
    return { deleted: uuid };
  },

  "add-from-compendium": async ({ actor: ref, uuids, reason }, ctx) => {
    const actor = await resolveActor(ref);
    const sources = [];
    const problems = [];
    for (const uuid of uuids) {
      const doc = await fromUuid(uuid);
      if (doc?.documentName === "Item") sources.push(doc);
      else problems.push(`${uuid}: not an Item`);
    }
    if (!sources.length) throw new Error(`Nothing to add. ${problems.join("; ")}`);
    const names = sources.map((d) => d.name);
    const title = `Add ${sources.length} item(s) to ${actor.name}`;
    if (!(await confirmChange(title, reason, { actor: actor.uuid, items: names }, ctx.timeoutMs))) throw denied();
    const data = sources.map((d) => game.items.fromCompendium(d));
    const created = await actor.createEmbeddedDocuments("Item", data);
    return { actor: actor.name, added: created.map((i) => i.name), skipped: problems };
  },

  "get-settings": ({ module }) => {
    const out = [];
    for (const setting of game.settings.settings.values()) {
      if (setting.namespace !== module) continue;
      let value;
      try {
        value = game.settings.get(setting.namespace, setting.key);
      } catch (err) {
        value = `[unreadable: ${err.message}]`;
      }
      const secret =
        (setting.namespace === MODULE_ID && setting.key === "bridgeToken") ||
        SECRET_KEY.test(setting.key) ||
        SECRET_KEY.test(setting.name ?? "");
      if (secret && value) value = "[redacted]";
      if (sizeOf(value) > 4000) value = { tooLarge: sizeOf(value), outline: outline(value) };
      out.push({
        key: setting.key,
        name: setting.name ? game.i18n.localize(setting.name) : null,
        hint: setting.hint ? game.i18n.localize(setting.hint).slice(0, 300) : undefined,
        scope: setting.scope,
        shownInMenu: Boolean(setting.config),
        value,
        default: secret ? undefined : setting.default,
        choices: setting.choices
          ? Object.fromEntries(
              Object.entries(setting.choices).map(([k, v]) => [k, typeof v === "string" ? game.i18n.localize(v) : v])
            )
          : undefined,
      });
    }
    if (!out.length) {
      const namespaces = [...new Set([...game.settings.settings.values()].map((s) => s.namespace))].sort();
      throw new Error(`No settings for "${module}". Namespaces with settings: ${namespaces.join(", ")}`);
    }
    return out;
  },

  "set-setting": async ({ module, key, value, reason }, ctx) => {
    if (module === MODULE_ID) throw new Error("The assistant cannot change its own settings.");
    const setting = game.settings.settings.get(`${module}.${key}`);
    if (!setting) throw new Error(`No setting ${module}.${key}. Use get-settings to list them.`);
    const before = game.settings.get(module, key);
    const name = setting.name ? game.i18n.localize(setting.name) : key;
    const title = `Change setting "${name}" (${module})`;
    if (!(await confirmChange(title, reason, { setting: `${module}.${key}`, scope: setting.scope, from: before, to: value }, ctx.timeoutMs))) {
      throw denied();
    }
    await game.settings.set(module, key, value);
    return { setting: `${module}.${key}`, value: game.settings.get(module, key) };
  },

  "list-module-commands": ({ module }) => {
    const commands = availableCommands(module);
    return commands.length ? commands : { commands: [], note: "No commands registered for active modules yet." };
  },

  "run-module-command": async ({ module, command, args = {}, reason }, ctx) => {
    const def = MODULE_COMMANDS[module]?.[command];
    if (!def) throw new Error(`No command ${module}/${command}. Use list-module-commands.`);
    if (!game.modules.get(module)?.active) throw new Error(`Module ${module} is not active in this world.`);
    if (def.changes) {
      const ok = await confirmChange(`${module}: ${command}`, reason, args, ctx.timeoutMs);
      if (!ok) throw denied();
    }
    return def.run(args);
  },

  /**
   * Map import, last step (called by the container's map-create-scene): make a
   * gridded scene, open it, and load the floor shape and doors into Dungeon
   * Draw, whose own save then builds the walls. Coordinates arrive relative to
   * the map's top-left corner and are shifted by the scene padding here.
   */
  /**
   * Approve a lesson before the container saves it. Lessons are added to a
   * skill (or every chat) for good, so the GM sees the exact sentence.
   */
  "confirm-lesson": async ({ skill, lesson, reason }, ctx) => {
    const where = skill === "general" ? "every chat" : `the ${skill} skill`;
    const ok = await confirmChange(`Remember for ${where}`, reason, { skill, lesson }, ctx.timeoutMs);
    if (!ok) throw new Error("The GM declined to save this lesson.");
    return { approved: true };
  },

  "build-dungeon-scene": async (args, ctx) => {
    const { name, reason, theme, width, height, gridSize, wkt, doors = [], secretDoors = [], interiorWalls = [], stairs = [] } = args;
    if (theme && !DD_THEMES[theme]) throw new Error(`Unknown Dungeon Draw theme "${theme}".`);
    if (!game.modules.get("dungeon-draw")?.active) {
      throw new Error("The Dungeon Draw module is not active in this world. Ask the GM to enable it, then retry.");
    }
    if (!wkt || !Number.isFinite(width) || !Number.isFinite(height) || !Number.isFinite(gridSize)) {
      throw new Error("Missing map geometry; run map-build first.");
    }
    const summary = {
      scene: name,
      theme: theme ?? "default",
      size: `${Math.round(width / gridSize)} × ${Math.round(height / gridSize)} squares at ${gridSize} px`,
      doors: doors.length,
      secretDoors: secretDoors.length,
      walls: interiorWalls.length,
      stairs: stairs.length,
    };
    if (!(await confirmChange("Create a Dungeon Draw scene", reason, summary, ctx.timeoutMs))) throw denied();

    const scene = await getDocumentClass("Scene").create({
      name,
      width,
      height,
      padding: 0.25,
      backgroundColor: "#000000",
      grid: { size: gridSize, distance: 5, units: "ft" },
      tokenVision: true,
    });
    await scene.view();
    if (canvas.scene?.id !== scene.id || !canvas.dungeon) {
      throw new Error(`Created ${scene.uuid}, but could not open it with Dungeon Draw's layer loaded.`);
    }
    const { sceneX: dx, sceneY: dy } = canvas.dimensions;
    const shiftedWkt = String(wkt).replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${+x + dx} ${+y + dy}`);
    const shift = (segs) => segs.map(([x0, y0, x1, y1]) => [x0 + dx, y0 + dy, x1 + dx, y1 + dy]);

    const layer = canvas.dungeon;
    if (!layer.dungeon) await layer.createNewDungeon();
    const dungeon = layer.dungeon;
    if (!dungeon?.journalEntry) throw new Error("Dungeon Draw did not create its journal entry for the scene.");
    const state = {
      wkt: shiftedWkt,
      themeAreas: [],
      doors: shift(doors),
      secretDoors: shift(secretDoors),
      interiorWalls: shift(interiorWalls),
      interiorWallShapes: [],
      invisibleWalls: [],
      invisibleWallShapes: [],
      stairs: stairs.map((q) => ({
        x1: q.x1 + dx, y1: q.y1 + dy, x2: q.x2 + dx, y2: q.y2 + dy,
        x3: q.x3 + dx, y3: q.y3 + dy, x4: q.x4 + dx, y4: q.y4 + dy,
      })),
      windows: [],
      // The new dungeon's default config, with the theme's changes on top.
      config: foundry.utils.mergeObject(foundry.utils.deepClone(dungeon.state()?.config ?? {}), DD_THEMES[theme ?? "default"]),
    };
    // A theme also sets the scene's background and grid, as picking it in Configure does.
    const look = state.config;
    if (theme && theme !== "default") {
      await scene.update({
        backgroundColor: look.sceneBackgroundColor ?? "#999999",
        "grid.color": look.sceneGridColor ?? "#000000",
        "grid.alpha": look.sceneGridOpacity ?? 0.2,
      });
    }
    await dungeon.journalEntry.setFlag("dungeon-draw", "dungeonState", JSON.stringify(state));
    await dungeon.loadFromJournalEntry();
    // Saving through Dungeon Draw draws the map and (if its makeFoundryWalls
    // setting is on) creates the Foundry walls and doors.
    await dungeon.pushState(dungeon.state().clone());
    const walls = scene.walls.contents;
    return {
      scene: scene.uuid,
      name: scene.name,
      journal: dungeon.journalEntry.uuid,
      walls: walls.filter((w) => !w.door).length,
      doors: walls.filter((w) => w.door === 1).length,
      secretDoors: walls.filter((w) => w.door === 2).length,
      makeFoundryWalls: game.settings.get("dungeon-draw", "makeFoundryWalls"),
    };
  },
};

export async function runTool(name, args, ctx = {}) {
  const handler = HANDLERS[name];
  if (!handler) throw new Error(`This module version has no tool "${name}". Update the module.`);
  return handler(args, ctx);
}

export const TOOL_NAMES = Object.keys(HANDLERS);
