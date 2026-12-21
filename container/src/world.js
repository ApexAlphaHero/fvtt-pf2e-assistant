// What each world runs, compared with the skills, for Claude's instructions.
//
// The GM's browser sends its active modules in the hello message. The bridge
// remembers them per world in /config/worlds.json: the first connection to a
// world (or the first after its memory expired) stores them, later ones update
// the memory only when the modules changed and note what changed. A memory
// not used for WORLD_MEMORY_DAYS (default 60) is deleted. Each run's system
// prompt lists which of the world's modules have a skill (load it before
// working with that module), which do not, which may be broken, and which
// skills belong to modules that are not active there.
import { readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";

const CONFIG_DIR = process.env.CLAUDE_CONFIG_DIR ?? "/config";
const WORLDS_FILE = path.join(CONFIG_DIR, "worlds.json");
const MEMORY_DAYS = Number(process.env.WORLD_MEMORY_DAYS ?? 60);
const DAY_MS = 24 * 60 * 60 * 1000;
const KEEP_CHANGES = 5;

const SKILLS_LIVE = path.join(process.env.WORKDIR ?? "/workspace", ".claude", "skills");

// Skills that are about a task, not one module; the modules they need.
const TASK_SKILLS = {
  "map-import": { needs: ["dungeon-draw"], what: "rebuild an uploaded map or PDF page as a scene" },
  "scene-from-prompt": { needs: ["dungeon-draw"], what: "make a new scene from a description alone" },
  "pf2e-actions": { needs: [], what: "work out and add a character's actions" },
};

const clean = (v, max) => String(v ?? "").replace(/[\r\n`]+/g, " ").trim().slice(0, max);
const isId = (v) => typeof v === "string" && /^[A-Za-z0-9_.-]{1,80}$/.test(v);

/** Validated copy of the hello message's world details, or null. */
export function readWorld(msg) {
  if (!Array.isArray(msg.modules)) return null;
  const modules = msg.modules
    .filter((m) => m && isId(m.id))
    .slice(0, 400)
    .map((m) => ({
      id: m.id,
      title: clean(m.title, 80) || m.id,
      version: clean(m.version, 20),
      problems: (Array.isArray(m.problems) ? m.problems : []).slice(0, 5).map((p) => clean(p, 150)),
    }));
  return {
    foundry: clean(msg.foundry, 20),
    system: { id: clean(msg.system?.id, 40), version: clean(msg.system?.version, 20) },
    modules,
  };
}

function skillNames() {
  try {
    return readdirSync(SKILLS_LIVE, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  } catch {
    return [];
  }
}

/** Markdown for the system prompt; empty when the browser sent nothing. */
export function worldSection(world) {
  if (!world) return "";
  const skills = new Set(skillNames());
  const active = new Map(world.modules.map((m) => [m.id, m]));
  const label = (m) => `${m.title} (\`${m.id}\`${m.version ? ` ${m.version}` : ""})`;

  const withSkill = world.modules.filter((m) => skills.has(m.id));
  const without = world.modules.filter((m) => !skills.has(m.id));
  const broken = world.modules.filter((m) => m.problems.length);
  const inactive = [...skills].filter((s) => !TASK_SKILLS[s] && !active.has(s)).sort();
  const tasks = Object.entries(TASK_SKILLS).filter(([s]) => skills.has(s));

  const lines = ["", "## This world", ""];
  lines.push(
    `Foundry ${world.foundry || "?"}, system ${world.system.id || "?"} ${world.system.version}. ` +
      `This is the assistant's memory of this world${world.remembered ? `, first remembered ${world.remembered}` : ""}, ` +
      "updated from the GM's browser whenever its modules change. Check it at the start of every request: " +
      "if the request touches a module below that has a skill, load that skill with the Skill tool first, " +
      "even when the GM does not name the module."
  );
  lines.push("", "Active modules with a skill (load it before working with the module):");
  lines.push(...(withSkill.length ? withSkill.map((m) => `- ${label(m)}: skill \`${m.id}\``) : ["- none"]));
  if (tasks.length) {
    lines.push("", "Skills for tasks:");
    for (const [s, t] of tasks) {
      const missing = t.needs.filter((id) => !active.has(id));
      lines.push(
        `- \`${s}\`: ${t.what}` + (missing.length ? ` (not usable here: needs ${missing.join(", ")}, which is not active)` : "")
      );
    }
  }
  lines.push(
    "",
    "Active modules without a skill (use `list-module-commands`, the module's settings and flags, and general knowledge; say when you are unsure):"
  );
  lines.push(...(without.length ? without.map((m) => `- ${label(m)}`) : ["- none"]));
  if (broken.length) {
    lines.push("", "Active modules that may not be working (mention this if the GM asks about them):");
    lines.push(...broken.map((m) => `- ${m.title}: ${m.problems.join("; ")}`));
  }
  const changes = world.changes ?? [];
  if (changes.length) {
    lines.push("", "Module changes in this world (newest last):");
    for (const c of changes) {
      const parts = [];
      if (c.added.length) parts.push(`added ${c.added.join(", ")}`);
      if (c.removed.length) parts.push(`removed ${c.removed.join(", ")}`);
      lines.push(`- ${c.date}: ${parts.join("; ")}`);
    }
  }
  if (inactive.length) {
    lines.push(
      "",
      `Skills for modules that are not active in this world (do not use them; if the GM asks for one of these modules, say it is not active): ${inactive.join(", ")}.`
    );
  }
  return lines.join("\n") + "\n";
}

const today = () => new Date().toISOString().slice(0, 10);

/** Per-world memory of the active modules. */
export class WorldMemory {
  #data = { worlds: {} };

  constructor() {
    try {
      const data = JSON.parse(readFileSync(WORLDS_FILE, "utf8"));
      if (data && typeof data.worlds === "object") this.#data = data;
    } catch {
      // No memory yet.
    }
    this.prune();
  }

  #save() {
    try {
      const tmp = `${WORLDS_FILE}.tmp`;
      writeFileSync(tmp, JSON.stringify(this.#data, null, 1));
      renameSync(tmp, WORLDS_FILE);
    } catch (err) {
      console.warn(`Cannot save ${WORLDS_FILE}: ${err.message}`);
    }
  }

  /**
   * Store what the browser reported for a world. Returns what happened, for a
   * notice to the GM: {status: "new"|"changed"|"same", added, removed, entry}.
   */
  remember(worldId, info) {
    if (!worldId) return { status: "same", entry: info };
    const old = this.#data.worlds[worldId];
    if (!info) return { status: "same", entry: old ?? null };
    const now = Date.now();
    if (!old) {
      const entry = { ...info, remembered: today(), lastUsed: now, changes: [] };
      this.#data.worlds[worldId] = entry;
      this.#save();
      return { status: "new", added: [], removed: [], entry };
    }
    const before = new Map(old.modules.map((m) => [m.id, m]));
    const after = new Map(info.modules.map((m) => [m.id, m]));
    const added = info.modules.filter((m) => !before.has(m.id)).map((m) => m.title);
    const removed = old.modules.filter((m) => !after.has(m.id)).map((m) => m.title);
    const entry = { ...old, ...info, lastUsed: now };
    if (added.length || removed.length) {
      entry.changes = [...(old.changes ?? []), { date: today(), added, removed }].slice(-KEEP_CHANGES);
    }
    this.#data.worlds[worldId] = entry;
    this.#save();
    return { status: added.length || removed.length ? "changed" : "same", added, removed, entry };
  }

  /** The world's memory, marked as used now. */
  use(worldId) {
    const entry = worldId ? this.#data.worlds[worldId] : null;
    if (!entry) return null;
    entry.lastUsed = Date.now();
    this.#save();
    return entry;
  }

  /** Delete memories not used for MEMORY_DAYS. */
  prune() {
    if (!(MEMORY_DAYS > 0)) return;
    const cutoff = Date.now() - MEMORY_DAYS * DAY_MS;
    let changed = false;
    for (const [id, entry] of Object.entries(this.#data.worlds)) {
      if (!(entry.lastUsed >= cutoff)) {
        delete this.#data.worlds[id];
        changed = true;
        console.log(`Forgot world ${id}: not used for ${MEMORY_DAYS} days`);
      }
    }
    if (changed) this.#save();
  }
}

/** One line for the GM about what the bridge now remembers. */
export function rememberNotice(result) {
  const entry = result.entry;
  if (!entry || result.status === "same") return null;
  const skills = new Set(skillNames());
  const n = entry.modules.length;
  const withSkill = entry.modules.filter((m) => skills.has(m.id)).length;
  if (result.status === "new") {
    return `New world for the assistant: it now remembers this world's ${n} active module${n === 1 ? "" : "s"} (${withSkill} with a skill).`;
  }
  const parts = [];
  if (result.added.length) parts.push(`added ${result.added.join(", ")}`);
  if (result.removed.length) parts.push(`removed ${result.removed.join(", ")}`);
  return `Modules changed since last time: ${parts.join("; ")}. The assistant's memory of this world is updated.`;
}
