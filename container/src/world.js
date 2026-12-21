// What this world runs, compared with the skills, for Claude's instructions.
//
// The GM's browser sends its active modules in the hello message. Each run's
// system prompt then lists which of them have a skill (load it before working
// with that module), which do not, which may be broken, and which skills
// belong to modules that are not active here.
import { readdirSync } from "node:fs";
import path from "node:path";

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
      "This list comes from the GM's browser when it connected. Check it at the start of every request: " +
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
  if (inactive.length) {
    lines.push(
      "",
      `Skills for modules that are not active in this world (do not use them; if the GM asks for one of these modules, say it is not active): ${inactive.join(", ")}.`
    );
  }
  return lines.join("\n") + "\n";
}
