// Map-import tools that run inside the container (no browser round trip),
// plus one that hands the finished geometry to the GM's browser.
//
// The heavy lifting is container/maptools/map_grid.py. Source files are read
// from Foundry's data folder, mounted read-only at FOUNDRY_DATA; working files
// (extracted map, overlays, plans) go to MAPS_DIR, which Claude may Read.
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const APP_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(APP_DIR, "maptools", "map_grid.py");
export const FOUNDRY_DATA = process.env.FOUNDRY_DATA ?? "/foundry-data";
export const MAPS_DIR = process.env.MAPS_DIR ?? "/config/maps";

function runScript(args) {
  return new Promise((resolve, reject) => {
    execFile("python3", ["-I", SCRIPT, ...args], { timeout: 180000, maxBuffer: 32 * 1024 * 1024 },
      (err, stdout, stderr) => {
        let out = null;
        try {
          out = JSON.parse(stdout);
        } catch {
          /* fall through */
        }
        if (out && out.ok === false) return reject(new Error(out.error));
        if (err || !out) return reject(new Error((stderr || String(err)).trim().split("\n").slice(-3).join(" ")));
        resolve(out);
      });
  });
}

/** Resolve a Foundry data path ("folder/map.pdf") inside FOUNDRY_DATA. */
function sourcePath(file) {
  const rel = decodeURIComponent(String(file).replace(/^\/+/, "").replace(/^Data\//, ""));
  const abs = path.resolve(FOUNDRY_DATA, rel);
  if (!abs.startsWith(path.resolve(FOUNDRY_DATA) + path.sep)) throw new Error("file must be inside Foundry's data folder");
  if (!existsSync(abs)) throw new Error(`No file at ${rel} in Foundry's data folder (is it mounted at ${FOUNDRY_DATA}?)`);
  return abs;
}

/** Working folder for one map id (letters, digits, - and _ only). */
function workDir(id, create = false) {
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(id ?? "")) throw new Error("map must be the id returned by map-analyze");
  const dir = path.join(MAPS_DIR, id);
  if (!create && !existsSync(path.join(dir, "grid.json"))) throw new Error(`No analysed map "${id}"; run map-analyze first`);
  if (create) mkdirSync(dir, { recursive: true });
  return dir;
}

function mapId(file, page) {
  const base = path.basename(file).replace(/\.[^.]+$/, "").replace(/[^A-Za-z0-9_-]+/g, "-").slice(0, 60);
  return `${base || "map"}-p${page}`;
}

const planSchema = z.object({
  rows: z.array(z.string()).describe("One string per map row; symbols . # ◤ ◥ ◣ ◢"),
  doors: z.array(z.string()).optional().describe('Door edges, e.g. ["L12:E", "N16:S"]'),
  secretDoors: z.array(z.string()).optional().describe("Secret door edges"),
  walls: z.array(z.string()).optional().describe("Thin walls on square edges (interior walls)"),
  stairs: z
    .array(z.object({
      area: z.string().describe('Block of squares, e.g. "G13:H13"'),
      run: z.enum(["N", "S", "E", "W"]).describe("Direction you walk along the stairs"),
    }))
    .optional()
    .describe("Stairs, drawn by Dungeon Draw (no walls)"),
});

function savePlan(dir, plan) {
  const file = path.join(dir, "plan.json");
  writeFileSync(file, JSON.stringify(plan));
  return file;
}

/** Dungeon Draw's built-in themes (module 5.0.0), applied by build-dungeon-scene. */
export const THEMES = [
  "default", "arcPavement", "basicBlack", "cavern", "checkerboard", "cobblestone", "dirt",
  "dungeonSquares", "grass", "groovyCarpet", "hexagon", "marble", "metalGrid", "metalSquares",
  "moldvayBlue", "neonBlueprint", "ruddyPaper", "water", "woodPlanks", "xenomorph",
];

const roomSchema = z.object({
  at: z.string().describe('Top-left square, e.g. "C3"'),
  width: z.number().int().min(1).max(60).describe("Squares across"),
  height: z.number().int().min(1).max(60).describe("Squares down"),
});

export const LOCAL_TOOLS = [
  {
    name: "map-generate",
    description:
      "Start a scene from a description, with no map file: lay out rooms joined by hallways on an empty grid (doors where hallways meet rooms). " +
      "Give a room count for a random layout, or a list of rooms (top-left square and size) and which rooms to connect. " +
      "Returns a map id, the rooms with their squares, a proposedPlan (same format as map-import: rows of . and #, doors, walls) and an overlay image to Read. " +
      "Edit the plan if needed, then map-build and map-create-scene as for an imported map.",
    input: {
      name: z.string().min(1).max(60).describe("Short name for the map, e.g. 'goblin warren'"),
      rooms: z.union([z.number().int().min(1).max(30), z.array(roomSchema).min(1).max(30)])
        .describe("Number of rooms (random layout), or the rooms to place"),
      connections: z.array(z.tuple([z.number().int().min(1), z.number().int().min(1)])).optional()
        .describe("Room pairs to join with a hallway, by room number (1 = first room), e.g. [[1,2],[2,3]]. Default: join every room the short way, plus a loop when there are 4 or more"),
      cols: z.number().int().min(4).max(200).optional().describe("Map width in squares (default: fits the rooms)"),
      rows: z.number().int().min(4).max(200).optional().describe("Map height in squares"),
      minRoom: z.number().int().min(2).max(30).optional().describe("Random rooms: smallest side in squares (default 4)"),
      maxRoom: z.number().int().min(2).max(30).optional().describe("Random rooms: largest side in squares (default 8)"),
      corridorWidth: z.union([z.literal(1), z.literal(2)]).optional().describe("Hallway width in squares (default 1)"),
      doors: z.boolean().optional().describe("Doors where hallways meet rooms (default true)"),
      loops: z.number().int().min(0).max(10).optional().describe("Extra hallways that make loops (random layouts)"),
      seed: z.number().int().optional().describe("Repeat a layout: pass the seed a previous call returned; omit for a new one"),
    },
    run: async ({ name, ...spec }) => {
      const id = `gen-${String(name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "map"}`;
      const dir = workDir(id, true);
      const specFile = path.join(dir, "spec.json");
      writeFileSync(specFile, JSON.stringify(spec));
      const out = await runScript(["generate", "--work", dir, "--spec", specFile]);
      return {
        map: id,
        seed: out.seed,
        squares: { cols: out.cols, rows: out.rows },
        rooms: out.rooms,
        hallways: out.links,
        overlay: out.overlay,
        proposedPlan: out.proposedPlan,
        next: "Read the overlay (red = solid). Change the plan if the GM asked for something it lacks, then map-build, show the preview, and map-create-scene with a theme.",
      };
    },
  },
  {
    name: "map-analyze",
    description:
      "Start a map import: read a gridded battle map (PDF page or image in Foundry's data folder), detect its grid and propose a plan. Returns the map id, a proposedPlan ready for map-build (rows of squares, thin walls, proposed doors), review areas to check with map-view, doorsToCheck, pitsOrLedges, and an overlay image path (red = solid, yellow = wall, blue = door, orange box = unsure) to look at with Read.",
    input: {
      file: z.string().describe('Path inside Foundry\'s data folder, e.g. "fvtt-pf2e-assistant/maps/dungeon.pdf"'),
      page: z.number().int().min(1).optional().describe("PDF page (default 1)"),
      gridPixels: z.number().min(20).max(1000).optional().describe("Square size in image pixels, if known (skips detection)"),
      rotate: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]).optional()
        .describe("Turn the map clockwise by this many degrees (default 0: as the PDF page shows it)"),
    },
    run: async ({ file, page = 1, gridPixels, rotate = 0 }) => {
      const src = sourcePath(file);
      const id = mapId(src, page);
      const dir = workDir(id, true);
      const args = ["analyze", "--input", src, "--page", String(page), "--work", dir];
      if (gridPixels) args.push("--grid", String(gridPixels));
      if (rotate) args.push("--rotate", String(rotate));
      const out = await runScript(args);
      return {
        map: id,
        source: file,
        pages: out.pages,
        page: out.page,
        orientation: out.rotated ? `turned ${out.rotated}° clockwise` : "as the page shows it",
        squares: { cols: out.cols, rows: out.rows },
        overlay: out.overlay,
        proposedPlan: out.proposedPlan,
        review: out.review,
        doorsToCheck: out.doorsToCheck,
        pitsOrLedges: out.pitsOrLedges,
        next: "Follow the map-import skill: Read the overlay, map-view each review area, fix proposedPlan, then map-build.",
      };
    },
  },
  {
    name: "map-view",
    description:
      "Render a labelled image of an analysed map for checking: the whole map or a block of squares (e.g. K10:P16) at full detail. With a plan, draws its solid areas (red), doors (blue), secret doors (magenta), walls (yellow) and stairs (green). Returns the image path to look at with Read.",
    input: {
      map: z.string().describe("Map id from map-analyze"),
      cells: z.string().optional().describe('Square range like "K10:P16"; omit for the whole map'),
      plan: planSchema.optional().describe("Plan to draw instead of the automatic one"),
    },
    run: async ({ map, cells, plan }) => {
      const dir = workDir(map);
      const args = ["view", "--work", dir];
      if (cells) args.push("--cells", cells);
      if (plan) args.push("--plan", savePlan(dir, plan));
      return runScript(args);
    },
  },
  {
    name: "map-build",
    description:
      "Turn a reviewed plan into Dungeon Draw geometry and save it for map-create-scene. Validates the plan (row count, row length, symbols, edges) and returns floor area, door counts and a preview image path to Read and show the GM. Does not change Foundry.",
    input: {
      map: z.string().describe("Map id from map-analyze"),
      plan: planSchema,
      cellSize: z.number().int().min(50).max(400).optional().describe("Scene grid size in pixels (default 150)"),
    },
    run: async ({ map, plan, cellSize = 150 }) => {
      const dir = workDir(map);
      const out = await runScript(["build", "--work", dir, "--plan", savePlan(dir, plan), "--cell", String(cellSize)]);
      writeFileSync(path.join(dir, "build.json"), JSON.stringify(out));
      return {
        map,
        squares: { cols: out.cols, rows: out.rows },
        sceneSize: { width: out.width, height: out.height, grid: out.cellSize },
        floorSquares: out.floorArea,
        doors: out.doors.length,
        secretDoors: out.secretDoors.length,
        walls: out.interiorWalls.length,
        stairs: out.stairs.length,
        preview: out.preview,
      };
    },
  },
  {
    name: "map-create-scene",
    description:
      "Create a Foundry scene from a built map and draw it with Dungeon Draw, which then creates the walls and doors. Needs the dungeon-draw module active. The GM approves first; their browser switches to the new scene.",
    confirm: true,
    forward: "build-dungeon-scene",
    input: {
      map: z.string().describe("Map id that map-build has saved"),
      name: z.string().min(1).max(100).describe("Scene name"),
      theme: z.enum(THEMES).optional()
        .describe("Dungeon Draw look: e.g. dirt, cavern, cobblestone, grass, woodPlanks, marble, water, basicBlack. Default: Dungeon Draw's default"),
      reason: z.string().describe("One sentence for the GM's approval dialog"),
    },
    // Returns the arguments for the browser tool; the geometry never passes through Claude.
    run: async ({ map, name, theme, reason }) => {
      const file = path.join(workDir(map), "build.json");
      if (!existsSync(file)) throw new Error(`Map "${map}" has not been built yet; run map-build first`);
      const b = JSON.parse(readFileSync(file, "utf8"));
      return {
        name, reason, theme,
        width: b.width, height: b.height, gridSize: b.cellSize,
        wkt: b.wkt, doors: b.doors, secretDoors: b.secretDoors, interiorWalls: b.interiorWalls,
        stairs: b.stairs ?? [],
      };
    },
  },
];
