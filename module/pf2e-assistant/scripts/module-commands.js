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

export const MODULE_COMMANDS = {};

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
