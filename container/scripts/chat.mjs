// Send one chat message to a running bridge as a fake GM browser.
// Tool calls are answered with canned pf2e data so no Foundry is needed.
//   BRIDGE_TOKEN=... node scripts/chat.mjs "What's Madug's AC?" [ws://127.0.0.1:8765/ws]
import WebSocket from "ws";

const text = process.argv[2] ?? "Use world-info, then tell me the system and world name.";
const url = process.argv[3] ?? "ws://127.0.0.1:8765/ws";

const CANNED = {
  "world-info": { world: "smoke-test", system: "pf2e", systemVersion: "8.7.0", foundry: "14.370" },
  "find-actors": [{ id: "a1", name: "Madug", type: "character", level: 3 }],
  "get-actor": {
    id: "a1", name: "Madug", type: "character", level: 3,
    hp: { value: 38, max: 45 }, ac: 19,
    saves: { fortitude: 9, reflex: 6, will: 7 }, perception: 7, conditions: [],
  },
};

const ws = new WebSocket(url);
ws.on("open", () => ws.send(JSON.stringify({ type: "hello", token: process.env.BRIDGE_TOKEN, user: "chat-test" })));
ws.on("close", (code, reason) => {
  if (code !== 1000) console.error(`\n[closed ${code} ${reason}]`);
  process.exit(code === 1000 ? 0 : 1);
});
ws.on("message", (raw) => {
  const msg = JSON.parse(raw);
  switch (msg.type) {
    case "ready":
      ws.send(JSON.stringify({ type: "chat", text, sessionId: process.env.SESSION || undefined }));
      break;
    case "text":
      process.stdout.write(msg.delta);
      break;
    case "tool":
      console.log(`\n[tool ${msg.name} ${JSON.stringify(msg.input)}]`);
      break;
    case "toolCall": {
      const result = CANNED[msg.tool];
      ws.send(JSON.stringify(
        result
          ? { type: "toolResult", id: msg.id, ok: true, result }
          : { type: "toolResult", id: msg.id, ok: false, error: `test has no data for ${msg.tool}` }
      ));
      break;
    }
    case "done":
      console.log(`\n[done session=${msg.sessionId} cost=$${msg.costUsd ?? "?"} ${msg.durationMs}ms${msg.isError ? " ERROR " + msg.result : ""}]`);
      ws.close(1000);
      break;
    case "error":
      console.error(`\n[error] ${msg.message}`);
      ws.close(1000);
      break;
  }
});
