// MCP server (stdio) that Claude Code starts for each run.
//
// Each tool call is forwarded to the bridge server over loopback HTTP; the
// bridge relays it to the GM's browser and returns the browser's answer.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { TOOLS } from "./tools.js";

const BRIDGE = process.env.BRIDGE_INTERNAL_URL;
const TOKEN = process.env.BRIDGE_INTERNAL_TOKEN;

const server = new McpServer({ name: "foundry", version: "0.1.0" });

for (const tool of TOOLS) {
  server.registerTool(
    tool.name,
    { description: tool.description, inputSchema: tool.input },
    async (args) => {
      try {
        const res = await fetch(`${BRIDGE}/internal/call`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Internal-Token": TOKEN },
          body: JSON.stringify({ tool: tool.name, args: args ?? {}, confirm: Boolean(tool.confirm) }),
        });
        const body = await res.json();
        if (!res.ok || !body.ok) {
          return {
            isError: true,
            content: [{ type: "text", text: body.error ?? `HTTP ${res.status}` }],
          };
        }
        const text =
          typeof body.result === "string" ? body.result : JSON.stringify(body.result, null, 1);
        return { content: [{ type: "text", text }] };
      } catch (err) {
        return { isError: true, content: [{ type: "text", text: String(err) }] };
      }
    }
  );
}

await server.connect(new StdioServerTransport());
