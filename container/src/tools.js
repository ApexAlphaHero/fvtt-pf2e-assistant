// Catalogue of Foundry tools offered to Claude Code.
//
// Only names, descriptions and input schemas live here. Every tool runs in the
// GM's browser: the pf2e-assistant module holds a handler with the same name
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
];
