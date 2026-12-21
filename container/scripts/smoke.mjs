// Smoke test without Claude: bridge + fake GM browser + MCP client.
// Run from container/:  node scripts/smoke.mjs
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import WebSocket from "ws";

const PORT = 18765;
const TOKEN = "smoke-test-token-0123456789";
const MCP_CONFIG = `/tmp/fvtt-pf2e-assistant-smoke-${process.pid}.json`;

const bridge = spawn(process.execPath, ["src/server.js"], {
  env: { ...process.env, PORT: String(PORT), BRIDGE_TOKEN: TOKEN, MCP_CONFIG_PATH: MCP_CONFIG },
  stdio: ["ignore", "pipe", "inherit"],
});
await new Promise((ok) => bridge.stdout.once("data", ok));

let failed = false;
const check = (cond, label) => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${label}`);
  if (!cond) failed = true;
};

try {
  // A wrong token is refused.
  const bad = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
  await new Promise((ok) => bad.on("open", ok));
  bad.send(JSON.stringify({ type: "hello", token: "wrong" }));
  const code = await new Promise((ok) => bad.on("close", ok));
  check(code === 4003, "wrong token is rejected");

  // Fake GM browser that answers tool calls.
  const gm = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
  await new Promise((ok) => gm.on("open", ok));
  gm.send(JSON.stringify({ type: "hello", token: TOKEN, user: "smoke", world: "test", foundry: "14.371", system: { id: "pf2e", version: "8.7.2" }, modules: [{ id: "item-piles", title: "Item Piles", version: "3", problems: [] }] }));
  const ready = await new Promise((ok) => gm.once("message", (m) => ok(JSON.parse(m))));
  check(ready.type === "ready", "GM hello accepted");
  gm.on("message", (raw) => {
    const msg = JSON.parse(raw);
    if (msg.type !== "toolCall") return;
    const reply =
      msg.tool === "world-info"
        ? { ok: true, result: { world: "test", system: "pf2e", echo: msg.args } }
        : { ok: false, error: `no handler for ${msg.tool}` };
    gm.send(JSON.stringify({ type: "toolResult", id: msg.id, ...reply }));
  });

  // MCP client, launched exactly as Claude Code would from the config.
  const cfg = JSON.parse(readFileSync(MCP_CONFIG, "utf8")).mcpServers.foundry;
  const client = new Client({ name: "smoke", version: "0" });
  await client.connect(new StdioClientTransport({ command: cfg.command, args: cfg.args, env: cfg.env }));
  const { tools } = await client.listTools();
  check(tools.length === 32, `MCP lists ${tools.length} tools`);
  const upd = tools.find((t) => t.name === "update-document");
  check(
    upd?.inputSchema?.properties?.changes?.type === "object" &&
      ["uuid", "changes", "reason"].every((k) => upd.inputSchema.required?.includes(k)),
    "update-document schema: changes is an object, uuid/changes/reason required"
  );
  const roll = tools.find((t) => t.name === "roll-check");
  check(roll?.inputSchema?.required?.includes("actor"), "roll-check schema has required actor");

  const res = await client.callTool({ name: "world-info", arguments: {} });
  check(!res.isError && res.content[0].text.includes('"system": "pf2e"'), "world-info round-trips through the GM socket");

  const err = await client.callTool({ name: "post-chat", arguments: { content: "hi" } });
  check(err.isError && err.content[0].text.includes("no handler"), "browser errors come back as tool errors");

  const health = await (await fetch(`http://127.0.0.1:${PORT}/health`)).json();
  check(health.gmConnected === true, "/health reports the GM connection");

  await client.close();
  gm.close();
} finally {
  bridge.kill();
}
process.exit(failed ? 1 : 0);
