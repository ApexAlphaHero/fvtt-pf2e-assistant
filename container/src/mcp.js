// MCP server (stdio) that Claude Code starts for each run.
//
// Browser tools (tools.js) are forwarded to the bridge server over loopback
// HTTP; the bridge relays them to the GM's browser and returns the answer.
// Local tools (map-tools.js) run here in the container; a local tool with
// `forward` prepares arguments and then calls that browser tool.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { TOOLS } from "./tools.js";
import { LOCAL_TOOLS } from "./map-tools.js";

const BRIDGE = process.env.BRIDGE_INTERNAL_URL;
const TOKEN = process.env.BRIDGE_INTERNAL_TOKEN;

const server = new McpServer({ name: "foundry", version: "0.2.0" });

async function callBrowser(tool, args, confirm) {
  const res = await fetch(`${BRIDGE}/internal/call`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Internal-Token": TOKEN },
    body: JSON.stringify({ tool, args: args ?? {}, confirm: Boolean(confirm) }),
  });
  const body = await res.json();
  if (!res.ok || !body.ok) throw new Error(body.error ?? `HTTP ${res.status}`);
  return body.result;
}

function reply(result) {
  const text = typeof result === "string" ? result : JSON.stringify(result, null, 1);
  return { content: [{ type: "text", text }] };
}

function failure(err) {
  return { isError: true, content: [{ type: "text", text: err?.message ?? String(err) }] };
}

for (const tool of TOOLS) {
  server.registerTool(
    tool.name,
    { description: tool.description, inputSchema: tool.input },
    async (args) => {
      try {
        return reply(await callBrowser(tool.name, args, tool.confirm));
      } catch (err) {
        return failure(err);
      }
    }
  );
}

for (const tool of LOCAL_TOOLS) {
  server.registerTool(
    tool.name,
    { description: tool.description, inputSchema: tool.input },
    async (args) => {
      try {
        const result = await tool.run(args ?? {});
        return reply(tool.forward ? await callBrowser(tool.forward, result, tool.confirm) : result);
      } catch (err) {
        return failure(err);
      }
    }
  );
}

await server.connect(new StdioServerTransport());
