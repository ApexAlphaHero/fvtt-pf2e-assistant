// WebSocket link from the GM's browser to the fvtt-pf2e-assistant container.
//
// Carries chat both ways and answers the container's tool calls by running
// the matching handler from tools.js in this browser.
import { MODULE_ID } from "./constants.js";
import { runTool } from "./tools.js";

const RETRY_MAX_MS = 30000;

export class BridgeConnection {
  /** @type {WebSocket|null} */
  #ws = null;
  #retryMs = 1000;
  #retryTimer = null;
  /** unconfigured | connecting | connected | disconnected | rejected | replaced */
  status = "disconnected";
  #listeners = new Set();

  /** Subscribe to {type: "status"} and every chat event from the container. */
  on(fn) {
    this.#listeners.add(fn);
    return () => this.#listeners.delete(fn);
  }

  #emit(event) {
    for (const fn of this.#listeners) {
      try {
        fn(event);
      } catch (err) {
        console.error(`${MODULE_ID} | listener failed`, err);
      }
    }
  }

  #setStatus(status) {
    this.status = status;
    this.#emit({ type: "status", status });
  }

  #url() {
    const configured = (game.settings.get(MODULE_ID, "bridgeUrl") ?? "").trim();
    if (configured) return configured;
    const scheme = window.location.protocol === "https:" ? "wss" : "ws";
    return `${scheme}://${window.location.host}${foundry.utils.getRoute("fvtt-pf2e-assistant/ws")}`;
  }

  connect() {
    clearTimeout(this.#retryTimer);
    this.#ws?.close(1000);
    const token = (game.settings.get(MODULE_ID, "bridgeToken") ?? "").trim();
    if (!token) {
      this.#setStatus("unconfigured");
      return;
    }
    this.#setStatus("connecting");
    const ws = new WebSocket(this.#url());
    this.#ws = ws;

    ws.addEventListener("open", () => {
      ws.send(JSON.stringify({
        type: "hello",
        token,
        user: game.user.name,
        world: game.world.id,
        retentionDays: game.settings.get(MODULE_ID, "retentionDays"),
        foundry: game.version,
        system: { id: game.system.id, version: game.system.version },
        modules: activeModules(),
      }));
    });
    ws.addEventListener("message", (event) => this.#onMessage(ws, event));
    ws.addEventListener("close", (event) => {
      if (this.#ws !== ws) return; // superseded by a newer connect()
      this.#ws = null;
      if (event.code === 4003) return this.#setStatus("rejected");
      if (event.code === 4000) return this.#setStatus("replaced");
      this.#setStatus("disconnected");
      this.#retryTimer = setTimeout(() => this.connect(), this.#retryMs);
      this.#retryMs = Math.min(this.#retryMs * 2, RETRY_MAX_MS);
    });
  }

  async #onMessage(ws, event) {
    let msg;
    try {
      msg = JSON.parse(event.data);
    } catch {
      return;
    }
    if (msg.type === "ready") {
      this.#retryMs = 1000;
      this.#setStatus("connected");
      return;
    }
    if (msg.type === "toolCall") {
      this.#emit({ type: "toolRunning", tool: msg.tool, args: msg.args });
      let reply;
      try {
        const result = await runTool(msg.tool, msg.args ?? {}, { timeoutMs: msg.timeoutMs });
        reply = { type: "toolResult", id: msg.id, ok: true, result };
      } catch (err) {
        console.warn(`${MODULE_ID} | tool ${msg.tool} failed`, err);
        reply = { type: "toolResult", id: msg.id, ok: false, error: err?.message ?? String(err) };
      }
      if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(reply));
      return;
    }
    this.#emit(msg);
  }

  /** Send a chat message; false if not connected. */
  chat(text, sessionId) {
    if (this.#ws?.readyState !== WebSocket.OPEN || this.status !== "connected") return false;
    this.#ws.send(JSON.stringify({ type: "chat", text, sessionId: sessionId || undefined }));
    return true;
  }

  /** Send any message to the bridge; false if not connected. */
  send(msg) {
    if (this.#ws?.readyState !== WebSocket.OPEN || this.status !== "connected") return false;
    this.#ws.send(JSON.stringify(msg));
    return true;
  }

  cancel() {
    if (this.#ws?.readyState === WebSocket.OPEN) this.#ws.send(JSON.stringify({ type: "cancel" }));
  }
}

/**
 * The world's active modules, with a note on any that may not be working:
 * a required module that is not active, made for other game systems, or
 * marked as not compatible with this Foundry version.
 */
function activeModules() {
  const generation = Number(game.release?.generation ?? String(game.version).split(".")[0]);
  const out = [];
  for (const m of game.modules) {
    if (!m.active) continue;
    const problems = [];
    for (const req of m.relationships?.requires ?? []) {
      if (req.type && req.type !== "module") continue;
      if (!game.modules.get(req.id)?.active) problems.push(`needs module "${req.id}", which is not active`);
    }
    const systems = [...(m.relationships?.systems ?? [])].map((s) => s.id);
    if (systems.length && !systems.includes(game.system.id)) problems.push(`made for ${systems.join(", ")}, not ${game.system.id}`);
    const maximum = Number(String(m.compatibility?.maximum ?? "").split(".")[0]);
    if (maximum && maximum < generation) problems.push(`marked as working only up to Foundry ${m.compatibility.maximum}`);
    out.push({ id: m.id, title: m.title, version: m.version, problems });
  }
  return out;
}
