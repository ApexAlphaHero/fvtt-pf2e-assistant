// Catalogue of Foundry tools offered to Claude Code.
//
// Only names, descriptions and input schemas live here. Every tool runs in the
// GM's browser: the fvtt-pf2e-assistant module holds a handler with the same name
// and executes it with the Foundry API, under that user's permissions.
import { z } from "zod";

const actorRef = z
  .string()
  .describe("Actor id, UUID (Actor.xxxx / Scene.x.Token.y) or exact actor name");

export const TOOLS = [
  {
    name: "world-info",
    description:
      "Foundry world, game system and version, current scene, active combat, and the logged-in users.",
    input: {},
  },
  {
    name: "list-modules",
    description:
      "Modules installed on this Foundry server: id, title, version, and whether each is active in this world.",
    input: {
      activeOnly: z.boolean().optional().describe("Only active modules (default true)"),
    },
  },
  {
    name: "get-selection",
    description:
      "Tokens the GM has selected (controlled) and targeted on the current scene, with actor ids.",
    input: {},
  },
  {
    name: "find-actors",
    description: "Search world actors by name. Returns id, name, type, level.",
    input: {
      query: z.string().optional().describe("Case-insensitive name substring; omit to list all"),
      type: z
        .string()
        .optional()
        .describe("pf2e actor type: character, npc, hazard, vehicle, familiar, loot, party"),
      limit: z.number().int().min(1).max(100).optional(),
    },
  },
  {
    name: "get-actor",
    description:
      "pf2e summary of one actor: level, traits, HP, AC, saves, perception, skills, speeds, conditions, strikes, spellcasting, and item list.",
    input: {
      actor: actorRef,
      includeItems: z.boolean().optional().describe("Include the full item list (default true)"),
    },
  },
  {
    name: "search-compendium",
    description:
      "Search compendium packs by name (e.g. spells, feats, equipment, bestiaries, conditions, actions). Returns UUIDs for get-document.",
    input: {
      query: z.string().describe("Case-insensitive name substring"),
      documentType: z
        .enum(["Actor", "Item", "JournalEntry", "RollTable", "Macro"])
        .optional(),
      pack: z.string().optional().describe("Limit to one pack id, e.g. pf2e.spells-srd"),
      limit: z.number().int().min(1).max(50).optional(),
    },
  },
  {
    name: "get-document",
    description:
      "Read any document by UUID (world or compendium): name, type, key system data and description as plain text.",
    input: {
      uuid: z.string(),
    },
  },
  {
    name: "search-journals",
    description: "Search world journal entries and their pages by name or text.",
    input: {
      query: z.string(),
      limit: z.number().int().min(1).max(50).optional(),
    },
  },
  {
    name: "read-journal",
    description: "Read a journal entry's pages as plain text.",
    input: {
      uuid: z.string().describe("JournalEntry or JournalEntryPage UUID"),
    },
  },
  {
    name: "post-chat",
    description:
      "Post a message to the Foundry chat log. Whispered to the GM by default; set public to show it to everyone.",
    input: {
      content: z.string().describe("Message text; simple HTML allowed"),
      public: z.boolean().optional(),
      speaker: z.string().optional().describe("Actor id or name to speak as"),
    },
  },
  {
    name: "roll-dice",
    description: "Roll a dice formula (e.g. 2d6+4) and post it to chat.",
    input: {
      formula: z.string(),
      flavor: z.string().optional(),
      blind: z.boolean().optional().describe("GM-only roll (default true)"),
    },
  },
  {
    name: "roll-check",
    description:
      "Roll a pf2e check for an actor: perception, a save (fortitude/reflex/will) or a skill (by slug, e.g. athletics, lore slugs too). Posts to chat.",
    input: {
      actor: actorRef,
      check: z
        .string()
        .describe("perception, fortitude, reflex, will, or a skill slug"),
      dc: z.number().int().optional(),
      secret: z.boolean().optional().describe("Blind GM roll (default true); false posts it publicly"),
    },
  },
  {
    name: "set-condition",
    description:
      "Apply a pf2e condition to an actor, or set its value (frightened 2). Value 0 removes it.",
    input: {
      actor: actorRef,
      condition: z.string().describe("Condition slug, e.g. frightened, off-guard, prone"),
      value: z.number().int().min(0).optional().describe("For valued conditions; 0 removes"),
    },
  },
  {
    name: "remove-condition",
    description: "Remove a pf2e condition from an actor entirely.",
    input: {
      actor: actorRef,
      condition: z.string(),
    },
  },

  // ------------------------------------------------------------ round 2
  // Tools marked confirm: true show the GM an Allow/Deny dialog in Foundry and
  // wait for the answer (up to a few minutes).
  {
    name: "get-document-raw",
    description:
      "Stored (source) data of any document by UUID, e.g. a tile's module flags, an actor's items, a wall's door settings. Narrow with path (dot notation, e.g. flags.monks-active-tiles or items.3). Too-large results come back as a key/size outline to narrow further.",
    input: {
      uuid: z.string(),
      path: z.string().optional().describe("Dot path into the data, e.g. flags, system.details, items"),
      maxChars: z.number().int().min(1000).max(100000).optional().describe("Default 30000"),
    },
  },
  {
    name: "list-placeables",
    description:
      "List documents placed on a scene (tiles, walls, lights, sounds, regions, drawings, notes, tokens, templates), with UUIDs, positions and which modules have flags on each.",
    input: {
      type: z.string().describe("Collection or document name: tiles, walls, lights, sounds, regions, drawings, notes, tokens, templates"),
      scene: z.string().optional().describe("Scene UUID or name; default the scene the GM is viewing"),
      query: z.string().optional().describe("Name/label substring"),
      flag: z.string().optional().describe("Only documents with flags from this module id"),
      limit: z.number().int().min(1).max(200).optional().describe("Default 50"),
    },
  },
  {
    name: "update-document",
    confirm: true,
    description:
      "Update any document by UUID with dot-path changes, e.g. {\"flags.monks-active-tiles.active\": true}. Use \"-=key\" with null to delete a key. Asks the GM to approve. User and Setting documents are refused (use set-setting).",
    input: {
      uuid: z.string(),
      changes: z.record(z.string(), z.unknown()).describe("Dot-path keys to new values"),
      reason: z.string().describe("One sentence the GM sees in the approval dialog"),
    },
  },
  {
    name: "create-document",
    confirm: true,
    description:
      "Create a document: world-level (Actor, Item, JournalEntry, Scene, Macro, RollTable…) or embedded in a parent (Item on an Actor, Tile/Wall/Region on a Scene, JournalEntryPage on a JournalEntry). Asks the GM to approve.",
    input: {
      documentName: z.string().describe("e.g. Item, Tile, Wall, JournalEntryPage, ActiveEffect"),
      data: z.record(z.string(), z.unknown()).describe("Document data (name, type, system, flags…)"),
      parent: z.string().optional().describe("Parent UUID for embedded documents"),
      reason: z.string(),
    },
  },
  {
    name: "delete-document",
    confirm: true,
    description: "Delete a document by UUID. Asks the GM to approve.",
    input: {
      uuid: z.string(),
      reason: z.string(),
    },
  },
  {
    name: "add-from-compendium",
    confirm: true,
    description:
      "Add compendium items (actions, feats, spells, equipment…) to an actor in one batch, keeping the compendium link. One approval for the whole batch.",
    input: {
      actor: actorRef,
      uuids: z.array(z.string()).min(1).max(100).describe("Compendium Item UUIDs"),
      reason: z.string(),
    },
  },
  {
    name: "get-settings",
    description:
      "A module's registered settings: key, name, scope, current value, default and choices. Values that look like secrets are redacted. Use module id 'core' or a system id too.",
    input: {
      module: z.string().describe("Module id, e.g. monks-little-details, pf2e-toolbelt, core, pf2e"),
    },
  },
  {
    name: "set-setting",
    confirm: true,
    description: "Change one setting (module.key). Asks the GM to approve. The fvtt-pf2e-assistant module's own settings cannot be changed.",
    input: {
      module: z.string(),
      key: z.string(),
      value: z.unknown(),
      reason: z.string(),
    },
  },
  {
    name: "list-module-commands",
    description:
      "Module commands this assistant can run (a fixed, reviewed list per module, e.g. triggering a Monk's Active Tile). Returns module, command, description and arguments.",
    input: {
      module: z.string().optional(),
    },
  },
  {
    name: "run-module-command",
    confirm: true,
    description: "Run a command from list-module-commands. Commands that change the world ask the GM to approve.",
    input: {
      module: z.string(),
      command: z.string(),
      args: z.record(z.string(), z.unknown()).optional(),
      reason: z.string(),
    },
  },
];
