// fvtt-pf2e-assistant bridge.
//
// One GM browser connects over a WebSocket (/ws). Each chat message from it
// starts a headless Claude Code run (`claude -p`, stream-json); the run's
// events stream back to the browser. Claude Code reaches Foundry through the
// MCP server in mcp.js, whose tool calls come back here on /internal/call and
// are relayed to the browser, which executes them and answers.
import { spawn } from "node:child_process";
import { randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";
import { Conversations, SESSION_ID } from "./conversations.js";
import { generalLessons, syncSkills } from "./lessons.js";
import { WorldMemory, readWorld, rememberNotice, worldSection } from "./world.js";

const APP_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.PORT ?? 8765);
const BRIDGE_TOKEN = process.env.BRIDGE_TOKEN ?? "";
const CLAUDE_MODEL = process.env.CLAUDE_MODEL ?? "";
const WORKDIR = process.env.WORKDIR ?? "/workspace";
const TOOL_TIMEOUT_MS = Number(process.env.TOOL_TIMEOUT_MS ?? 30000);
// Tools that wait for the GM to click Allow/Deny in Foundry.
const CONFIRM_TIMEOUT_MS = Number(process.env.CONFIRM_TIMEOUT_MS ?? 300000);
const MCP_CONFIG = process.env.MCP_CONFIG_PATH ?? "/tmp/fvtt-pf2e-assistant-mcp.json";
// Map-import working files (extracted maps, overlays) that Claude may Read.
const MAPS_DIR = process.env.MAPS_DIR ?? "/config/maps";
try {
  mkdirSync(MAPS_DIR, { recursive: true });
} catch (err) {
  console.warn(`Cannot create ${MAPS_DIR}: ${err.message}`);
}

// Skills with their lessons, rebuilt from the shipped copies at every start.
try {
  syncSkills();
} catch (err) {
  console.warn(`Cannot prepare skills: ${err.message}`);
}

// Saved conversations, kept for each world's retention period.
const conversations = new Conversations(WORKDIR);
conversations.onTitle = (id, title) => send(gm, { type: "conversationTitle", id, title });
// What each world runs, kept until it goes unused for WORLD_MEMORY_DAYS.
const worlds = new WorldMemory();
setInterval(() => {
  conversations.prune();
  worlds.prune();
}, 6 * 60 * 60 * 1000).unref();

const PROMPT_FILE = "/tmp/fvtt-pf2e-assistant-prompt.md";
/**
 * System prompt for one run: the shipped prompt, the general lessons and what
 * the GM's world runs compared with the skills.
 */
function promptFile(ws) {
  writeFileSync(
    PROMPT_FILE,
    readFileSync(path.join(APP_DIR, "system-prompt.md"), "utf8") + generalLessons() + worldSection(worlds.use(ws?.world))
  );
  return PROMPT_FILE;
}

if (BRIDGE_TOKEN.length < 16) {
  console.error("BRIDGE_TOKEN must be set to a random string of at least 16 characters.");
  process.exit(1);
}

// Token the MCP subprocess uses to call back into this server. Fresh per start.
const INTERNAL_TOKEN = randomBytes(24).toString("hex");

writeFileSync(
  MCP_CONFIG,
  JSON.stringify({
    mcpServers: {
      foundry: {
        command: process.execPath,
        args: [path.join(APP_DIR, "src", "mcp.js")],
        env: {
          BRIDGE_INTERNAL_URL: `http://127.0.0.1:${PORT}`,
          BRIDGE_INTERNAL_TOKEN: INTERNAL_TOKEN,
        },
      },
    },
  }),
  { mode: 0o600 }
);

function tokenMatches(given, expected) {
  const a = Buffer.from(String(given ?? ""));
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** The connected GM browser, if any. */
let gm = null;
/** The running Claude Code process, if any. */
let run = null;
/** Tool calls waiting for the browser: id -> {resolve, timer}. */
const pending = new Map();

function send(ws, msg) {
  if (ws && ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
}

function failPending(reason) {
  for (const [id, p] of pending) {
    clearTimeout(p.timer);
    p.resolve({ ok: false, error: reason });
    pending.delete(id);
  }
}

// ---------------------------------------------------------------- Claude runs

function claudeArgs(ws, sessionId) {
  const args = [
    "-p",
    "--output-format", "stream-json",
    "--verbose",
    "--include-partial-messages",
    "--mcp-config", MCP_CONFIG,
    "--strict-mcp-config",
    // Built-in tools: only skills and read-only file access (for skill files).
    "--tools", "Skill,Read,Glob,Grep",
    // Read, Glob and Grep are deliberately not allowed by name: a bare "Read"
    // rule would allow any path, including /proc/*/environ (the OAuth token),
    // /config (sessions) and /foundry-data. Without it, Claude Code allows
    // reads only in the working directory (WORKDIR, the skills) and the
    // --add-dir folders below; dontAsk denies everything else.
    "--allowedTools", "mcp__foundry", "Skill",
    "--permission-mode", "dontAsk",
    "--append-system-prompt-file", promptFile(ws),
    // Retention is the bridge's job (each world's setting); stop Claude Code's
    // own 30-day cleanup from deleting conversations before that.
    "--settings", JSON.stringify({ cleanupPeriodDays: 3650 }),
    // Map-import overlays and previews, so Claude can look at them.
    "--add-dir", MAPS_DIR,
  ];
  if (CLAUDE_MODEL) args.push("--model", CLAUDE_MODEL);
  if (sessionId) args.push("--resume", sessionId);
  return args;
}

function startRun(ws, text, sessionId) {
  if (run?.answered) {
    // The previous run has sent its answer but the process is still exiting
    // (saving the session). Start as soon as it is gone.
    run.once("close", () => startRun(ws, text, sessionId));
    return;
  }
  if (run) {
    send(ws, { type: "error", message: "Claude is still answering the previous message." });
    return;
  }
  if (sessionId && !conversations.exists(sessionId)) {
    send(ws, { type: "notice", message: "That conversation is no longer saved, so this starts a new one." });
    sessionId = null;
  }
  const child = spawn("claude", claudeArgs(ws, sessionId), {
    cwd: WORKDIR,
    stdio: ["pipe", "pipe", "pipe"],
  });
  run = child;
  child.sessionId = sessionId;
  child.stdin.end(text);

  let buffer = "";
  let stderr = "";
  let gotResult = false;

  child.stdout.on("data", (chunk) => {
    buffer += chunk;
    let nl;
    while ((nl = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (!line) continue;
      let msg;
      try {
        msg = JSON.parse(line);
      } catch {
        continue;
      }
      if (msg.type === "result") {
        gotResult = true;
        child.answered = true;
      }
      if ((msg.type === "system" && msg.subtype === "init") || msg.type === "result") {
        child.sessionId = msg.session_id ?? child.sessionId;
        conversations.touch(msg.session_id, { world: ws.world, user: ws.user, prompt: text });
      }
      relayEvent(ws, msg);
    }
  });
  child.stderr.on("data", (chunk) => {
    stderr = (stderr + chunk).slice(-4000);
  });
  child.on("close", (code, signal) => {
    run = null;
    if (signal) send(ws, { type: "done", cancelled: true });
    else if (!gotResult) {
      send(ws, {
        type: "error",
        message: `Claude Code exited (${code}) without an answer. ${stderr.trim()}`.trim(),
      });
    }
  });
  child.on("error", (err) => {
    run = null;
    send(ws, { type: "error", message: `Could not start Claude Code: ${err.message}` });
  });
}

/** Translate one stream-json line from Claude Code into a browser event. */
function relayEvent(ws, msg) {
  switch (msg.type) {
    case "system":
      if (msg.subtype === "init") send(ws, { type: "session", sessionId: msg.session_id });
      break;
    case "stream_event": {
      const ev = msg.event;
      if (ev?.type === "content_block_delta" && ev.delta?.type === "text_delta") {
        send(ws, { type: "text", delta: ev.delta.text });
      }
      break;
    }
    case "assistant":
      for (const block of msg.message?.content ?? []) {
        if (block.type === "tool_use") {
          send(ws, { type: "tool", name: block.name, input: block.input });
        }
      }
      // A full assistant message ends one text block; start a new paragraph.
      send(ws, { type: "textEnd" });
      break;
    case "result":
      send(ws, {
        type: "done",
        sessionId: msg.session_id,
        isError: Boolean(msg.is_error),
        result: msg.is_error ? msg.result : undefined,
        costUsd: msg.total_cost_usd,
        durationMs: msg.duration_ms,
      });
      break;
  }
}

// ---------------------------------------------------------------- HTTP

function readJson(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (c) => {
      data += c;
      if (data.length > 1_000_000) req.destroy();
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(data || "{}"));
      } catch (e) {
        reject(e);
      }
    });
  });
}

function reply(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/health") {
    return reply(res, 200, { ok: true, gmConnected: Boolean(gm), busy: Boolean(run && !run.answered) });
  }

  if (req.method === "POST" && req.url === "/internal/call") {
    // Loopback only, and only the MCP subprocess knows the token.
    const remote = req.socket.remoteAddress;
    if (!["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(remote)) {
      return reply(res, 403, { ok: false, error: "forbidden" });
    }
    if (!tokenMatches(req.headers["x-internal-token"], INTERNAL_TOKEN)) {
      return reply(res, 403, { ok: false, error: "forbidden" });
    }
    let body;
    try {
      body = await readJson(req);
    } catch {
      return reply(res, 400, { ok: false, error: "bad json" });
    }
    if (!gm) {
      return reply(res, 200, {
        ok: false,
        error: "No GM browser is connected to the assistant, so Foundry cannot be reached.",
      });
    }
    const id = randomUUID();
    const timeoutMs = body.confirm ? CONFIRM_TIMEOUT_MS : TOOL_TIMEOUT_MS;
    const answer = await new Promise((resolve) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        resolve({ ok: false, error: `Foundry did not answer within ${timeoutMs / 1000}s.` });
      }, timeoutMs);
      pending.set(id, { resolve, timer });
      // The browser auto-denies an unanswered approval a little before this.
      send(gm, { type: "toolCall", id, tool: body.tool, args: body.args ?? {}, timeoutMs });
    });
    return reply(res, 200, answer);
  }

  reply(res, 404, { ok: false, error: "not found" });
});

// ---------------------------------------------------------------- WebSocket

const wss = new WebSocketServer({ server, path: "/ws", maxPayload: 4 * 1024 * 1024 });

// Ping every 30s: keeps proxies (SWAG closes idle links after 240s) from
// dropping the GM's connection, and drops browsers that stopped answering.
const heartbeat = setInterval(() => {
  for (const ws of wss.clients) {
    if (ws.alive === false) {
      ws.terminate();
      continue;
    }
    ws.alive = false;
    ws.ping();
  }
}, 30000);
wss.on("close", () => clearInterval(heartbeat));

wss.on("connection", (ws) => {
  ws.alive = true;
  ws.on("pong", () => (ws.alive = true));
  let authed = false;
  const helloTimer = setTimeout(() => ws.close(4001, "auth timeout"), 10000);

  ws.on("message", (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }

    if (!authed) {
      if (msg.type !== "hello" || !tokenMatches(msg.token, BRIDGE_TOKEN)) {
        ws.close(4003, "bad token");
        return;
      }
      authed = true;
      clearTimeout(helloTimer);
      // Latest GM browser wins; tell the previous one why it lost the link.
      if (gm && gm !== ws) gm.close(4000, "replaced by another GM browser");
      gm = ws;
      ws.world = typeof msg.world === "string" ? msg.world.slice(0, 100) : null;
      ws.user = typeof msg.user === "string" ? msg.user.slice(0, 100) : null;
      const remembered = worlds.remember(ws.world, readWorld(msg));
      if (msg.retentionDays !== undefined) conversations.setRetention(ws.world, msg.retentionDays);
      console.log(`GM connected: ${msg.user ?? "?"} in world ${msg.world ?? "?"}`);
      send(ws, { type: "ready", busy: Boolean(run && !run.answered) });
      const notice = rememberNotice(remembered);
      if (notice) send(ws, { type: "notice", message: notice });
      return;
    }

    switch (msg.type) {
      case "chat":
        if (typeof msg.text === "string" && msg.text.trim()) {
          startRun(ws, msg.text, msg.sessionId || null);
        }
        break;
      case "cancel":
        run?.kill("SIGTERM");
        break;
      case "settings":
        if (msg.retentionDays !== undefined) conversations.setRetention(ws.world, msg.retentionDays);
        break;
      case "listConversations":
        send(ws, { type: "conversations", items: conversations.list(ws.world) });
        break;
      case "loadConversation":
        try {
          send(ws, { type: "transcript", id: msg.id, messages: conversations.transcript(msg.id) });
        } catch (err) {
          send(ws, { type: "notice", message: err.message });
        }
        break;
      case "deleteConversation":
        if (SESSION_ID.test(msg.id ?? "") && !(run && run.sessionId === msg.id)) conversations.remove(msg.id);
        send(ws, { type: "conversations", items: conversations.list(ws.world) });
        break;
      case "toolResult": {
        const p = pending.get(msg.id);
        if (p) {
          clearTimeout(p.timer);
          pending.delete(msg.id);
          p.resolve(msg.ok ? { ok: true, result: msg.result } : { ok: false, error: msg.error });
        }
        break;
      }
    }
  });

  ws.on("close", () => {
    clearTimeout(helloTimer);
    if (gm === ws) {
      gm = null;
      failPending("The GM browser disconnected.");
      console.log("GM disconnected");
    }
  });
});

server.listen(PORT, () => console.log(`fvtt-pf2e-assistant bridge listening on :${PORT}`));
