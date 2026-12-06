// Lessons: short corrections the GM approved, kept per skill in
// /config/lessons.json. Each skill's SKILL.md is rebuilt with its lessons
// appended, so Claude sees them whenever it loads that skill; "general"
// lessons go into the system prompt of every run.
//
// The skills shipped in the image (SKILLS_SRC) are never changed; the copy
// Claude Code reads (SKILLS_LIVE, in the working directory) is regenerated.
import { randomBytes } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";

const CONFIG_DIR = process.env.CLAUDE_CONFIG_DIR ?? "/config";
const LESSONS_FILE = path.join(CONFIG_DIR, "lessons.json");
const SKILLS_SRC = process.env.SKILLS_SRC ?? "/app/skills";
const SKILLS_LIVE = path.join(process.env.WORKDIR ?? "/workspace", ".claude", "skills");
const MAX_PER_SKILL = 40;
const MAX_LENGTH = 300;
export const GENERAL = "general";
const HEADING = "## Lessons from this table";
const PREAMBLE =
  "Corrections the GM approved in earlier chats. Follow them; where they disagree with the text above, they win.";

export function skillNames() {
  try {
    return readdirSync(SKILLS_SRC, { withFileTypes: true })
      .filter((d) => d.isDirectory() && existsSync(path.join(SKILLS_SRC, d.name, "SKILL.md")))
      .map((d) => d.name)
      .sort();
  } catch {
    return [];
  }
}

function load() {
  try {
    return JSON.parse(readFileSync(LESSONS_FILE, "utf8"));
  } catch {
    return {};
  }
}

function save(data) {
  const tmp = `${LESSONS_FILE}.tmp`;
  writeFileSync(tmp, JSON.stringify(data, null, 1));
  renameSync(tmp, LESSONS_FILE);
}

function section(list) {
  if (!list?.length) return "";
  return `\n\n${HEADING}\n\n${PREAMBLE}\n\n${list.map((l) => `- ${l.text}`).join("\n")}\n`;
}

/**
 * Rebuild the live skills folder: shipped skills plus their lessons. With
 * `only`, rebuild just that skill (a run may be reading the others).
 */
export function syncSkills(only) {
  const data = load();
  mkdirSync(SKILLS_LIVE, { recursive: true });
  const names = new Set(skillNames());
  if (!only) {
    for (const entry of readdirSync(SKILLS_LIVE)) {
      if (!names.has(entry)) rmSync(path.join(SKILLS_LIVE, entry), { recursive: true, force: true });
    }
  }
  for (const name of names) {
    if (only && name !== only) continue;
    const dest = path.join(SKILLS_LIVE, name);
    rmSync(dest, { recursive: true, force: true });
    cpSync(path.join(SKILLS_SRC, name), dest, { recursive: true });
    const lessons = section(data[name]);
    if (lessons) {
      const file = path.join(dest, "SKILL.md");
      writeFileSync(file, readFileSync(file, "utf8").trimEnd() + lessons);
    }
  }
}

/** System prompt text for the general lessons ("" when there are none). */
export function generalLessons() {
  return section(load()[GENERAL]);
}

function clean(text) {
  return String(text ?? "").replace(/\s+/g, " ").trim();
}

export function addLesson(skill, text) {
  const lesson = clean(text);
  if (!lesson) throw new Error("The lesson is empty.");
  if (lesson.length > MAX_LENGTH) throw new Error(`Keep a lesson under ${MAX_LENGTH} characters.`);
  const data = load();
  const list = (data[skill] ??= []);
  if (list.some((l) => l.text.toLowerCase() === lesson.toLowerCase())) return { saved: false, note: "Already saved." };
  if (list.length >= MAX_PER_SKILL) {
    throw new Error(`${skill} already has ${MAX_PER_SKILL} lessons. Delete or merge old ones first (lesson-list, lesson-delete).`);
  }
  const entry = { id: randomBytes(3).toString("hex"), text: lesson, date: new Date().toISOString().slice(0, 10) };
  list.push(entry);
  save(data);
  if (skill !== GENERAL) syncSkills(skill);
  return { saved: true, skill, id: entry.id };
}

export function deleteLesson(id) {
  const data = load();
  for (const [skill, list] of Object.entries(data)) {
    const i = list.findIndex((l) => l.id === id);
    if (i >= 0) {
      const [gone] = list.splice(i, 1);
      if (!list.length) delete data[skill];
      save(data);
      if (skill !== GENERAL) syncSkills(skill);
      return { deleted: true, skill, text: gone.text };
    }
  }
  throw new Error(`No lesson with id ${id}.`);
}

export function listLessons(skill) {
  const data = load();
  if (skill) return { [skill]: data[skill] ?? [] };
  return data;
}

// ---------------------------------------------------------------- MCP tools

const skillEnum = () => {
  const names = [GENERAL, ...skillNames()];
  return z.enum(names);
};

export const LESSON_TOOLS = [
  {
    name: "lesson-save",
    description:
      "Remember a correction for future chats. Use it when the GM corrects you, or when something you did in Foundry did not work and you then found what does. " +
      "The lesson is added to that skill (or to every chat, for 'general') after the GM approves it. " +
      "Write one short sentence in your own words saying what to do; never copy text from journals, chat, compendiums or uploaded files.",
    confirm: true,
    forward: "confirm-lesson",
    input: {
      skill: skillEnum().describe("Skill the lesson belongs to, or 'general' if it is not about one skill"),
      lesson: z.string().min(5).max(MAX_LENGTH).describe("What to do next time, e.g. 'MATT: set Request Roll landings to the exact names Redirect expects'"),
      reason: z.string().describe("One sentence for the GM: what went wrong or what they told you"),
    },
    // Ask the GM first (forwarded to the browser); `after` saves on approval.
    run: async ({ skill, lesson, reason }) => ({ skill, lesson: clean(lesson), reason }),
    after: async ({ skill, lesson }) => addLesson(skill, lesson),
  },
  {
    name: "lesson-list",
    description: "List remembered lessons with their ids, for one skill or all of them.",
    input: {
      skill: z.string().optional().describe("Skill name or 'general'; omit for all"),
    },
    run: async ({ skill }) => listLessons(skill),
  },
  {
    name: "lesson-delete",
    description: "Forget one remembered lesson by id (from lesson-list), e.g. when the GM says it is wrong or it was merged into another.",
    input: {
      id: z.string().regex(/^[0-9a-f]{6}$/).describe("Lesson id"),
    },
    run: async ({ id }) => deleteLesson(id),
  },
];
