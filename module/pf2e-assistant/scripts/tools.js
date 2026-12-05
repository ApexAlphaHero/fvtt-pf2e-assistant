// Foundry tool handlers, called by name from the pf2e-assistant container.
//
// Every handler runs in the GM's browser with the GM's permissions. Names and
// input schemas must match container/src/tools.js.

const MAX_TEXT = 12000;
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

// ---------------------------------------------------------------- handlers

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
};

export async function runTool(name, args) {
  const handler = HANDLERS[name];
  if (!handler) throw new Error(`This module version has no tool "${name}". Update the module.`);
  return handler(args);
}

export const TOOL_NAMES = Object.keys(HANDLERS);
