/**
 * PF2E Assistant: a GM-only sidebar chat with Claude Code.
 *
 * The GM's browser keeps a WebSocket to the fvtt-pf2e-assistant container. Chat
 * goes over it, and Claude's Foundry tool calls come back over it to run
 * here (tools.js) with the GM's permissions. Players get nothing: the tab is
 * GM-only and the connection settings are stored per browser.
 */
import { MODULE_ID } from "./constants.js";
import { BridgeConnection } from "./connection.js";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { AbstractSidebarTab } = foundry.applications.sidebar;

const MAX_HISTORY = 200;
const connection = new BridgeConnection();

// ---------------------------------------------------------------- chat state

/** Conversation shown in the tab; survives tab re-renders and page reloads. */
const state = {
  /** @type {Array<{role: "user"|"assistant"|"tool"|"error", text: string, streaming?: boolean}>} */
  history: [],
  busy: false,
  draft: "",
  /** Files uploaded for the next message: {name, path}. */
  attachments: [],
  /** "chat", or "conversations" while the list of saved chats is shown. */
  view: "chat",
  /** Saved conversations from the container, or null while loading. */
  conversations: null,
};

const UPLOAD_DIR = `${MODULE_ID}/maps`;
const UPLOAD_TYPES = /\.(pdf|png|jpe?g|webp)$/i;

/** Upload a file to Foundry's data folder for the assistant to read. */
async function uploadAttachment(file) {
  if (!UPLOAD_TYPES.test(file.name)) {
    ui.notifications.warn(game.i18n.localize("PF2EAI.AttachTypes"));
    return;
  }
  const FP = foundry.applications.apps.FilePicker.implementation;
  try {
    await FP.createDirectory("data", MODULE_ID).catch(() => {});
    await FP.createDirectory("data", UPLOAD_DIR).catch(() => {});
    const res = await FP.upload("data", UPLOAD_DIR, file, {}, { notify: false });
    if (!res?.path) return;
    state.attachments.push({ name: file.name, path: decodeURIComponent(res.path) });
    tab()?.render();
  } catch (err) {
    ui.notifications.error(`${game.i18n.localize("PF2EAI.AttachFailed")}: ${err.message ?? err}`);
  }
}

function saveHistory() {
  state.history = state.history.slice(-MAX_HISTORY);
  const stored = state.history.map(({ role, text }) => ({ role, text }));
  game.settings.set(MODULE_ID, "history", stored);
}

function tab() {
  return ui.pf2eAssistant?.rendered ? ui.pf2eAssistant : null;
}

/** The sidebar tab and its pop-out window, whichever are open. */
function views() {
  const main = ui.pf2eAssistant;
  return [main, main?.popout].filter((v) => v?.rendered);
}

function lastStreaming() {
  const last = state.history.at(-1);
  return last?.role === "assistant" && last.streaming ? last : null;
}

function toolLabel(name, input) {
  const short = name.replace(/^mcp__foundry__/, "");
  if (short === "Skill") return `skill: ${input?.skill ?? input?.name ?? "?"}`;
  const firstArg = input && Object.values(input).find((v) => typeof v === "string");
  return firstArg ? `${short}: ${firstArg}` : short;
}

connection.on((event) => {
  switch (event.type) {
    case "status":
      if (event.status !== "connected") state.busy = false;
      tab()?.render();
      return;
    case "session":
      game.settings.set(MODULE_ID, "sessionId", event.sessionId);
      return;
    case "text": {
      let entry = lastStreaming();
      if (!entry) {
        entry = { role: "assistant", text: "", streaming: true };
        state.history.push(entry);
        views().forEach((v) => v.renderLog());
      }
      entry.text += event.delta;
      views().forEach((v) => v.updateLastBubble());
      return;
    }
    case "textEnd": {
      const entry = lastStreaming();
      if (entry) entry.streaming = false;
      return;
    }
    case "tool":
      if (lastStreaming()) lastStreaming().streaming = false;
      state.history.push({ role: "tool", text: toolLabel(event.name, event.input) });
      views().forEach((v) => v.renderLog());
      return;
    case "done":
      state.busy = false;
      if (lastStreaming()) lastStreaming().streaming = false;
      if (event.sessionId) game.settings.set(MODULE_ID, "sessionId", event.sessionId);
      if (event.cancelled) state.history.push({ role: "error", text: "Stopped." });
      else if (event.isError) state.history.push({ role: "error", text: event.result || "Claude Code reported an error." });
      saveHistory();
      tab()?.render();
      return;
    case "error":
      state.busy = false;
      state.history.push({ role: "error", text: event.message });
      saveHistory();
      tab()?.render();
      return;
    case "notice":
      state.history.push({ role: "notice", text: event.message });
      if (state.view === "conversations") state.view = "chat";
      saveHistory();
      tab()?.render();
      return;
    case "conversations":
      state.conversations = event.items ?? [];
      if (state.view === "conversations") views().forEach((v) => v.renderLog());
      return;
    case "conversationTitle": {
      const item = state.conversations?.find((c) => c.id === event.id);
      if (item) item.title = event.title;
      if (state.view === "conversations") views().forEach((v) => v.renderLog());
      return;
    }
    case "transcript":
      state.history = event.messages ?? [];
      state.view = "chat";
      game.settings.set(MODULE_ID, "sessionId", event.id);
      saveHistory();
      tab()?.render();
      return;
  }
});

// ---------------------------------------------------------------- rendering

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

let converter = null;
/** Markdown to HTML. Input is escaped first, so no HTML from Claude reaches the page. */
function markdown(text) {
  const safe = escapeHtml(text);
  if (globalThis.showdown) {
    converter ??= new showdown.Converter({ tables: true, strikethrough: true, openLinksInNewWindow: true });
    // Tables scroll sideways in their own box instead of being cut off.
    return converter
      .makeHtml(safe)
      .replace(/<table>/g, '<div class="table-wrap"><table>')
      .replace(/<\/table>/g, "</table></div>");
  }
  return safe.replace(/\n/g, "<br>");
}

function bubble(entry, index) {
  const el = document.createElement("div");
  el.dataset.index = index;
  el.classList.add("bubble", entry.role);
  if (entry.role === "assistant") el.innerHTML = markdown(entry.text);
  else if (entry.role === "tool") {
    el.innerHTML = `<i class="fa-solid fa-wrench"></i> `;
    el.append(entry.text);
  } else if (entry.role === "error") {
    el.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> `;
    el.append(entry.text);
  } else if (entry.role === "notice") {
    el.innerHTML = `<i class="fa-solid fa-circle-info"></i> `;
    el.append(entry.text);
  } else el.textContent = entry.text;
  if ((entry.role === "assistant" || entry.role === "user") && !entry.streaming) {
    const copy = document.createElement("a");
    copy.className = "copy";
    copy.dataset.action = "copyMessage";
    copy.dataset.index = index;
    copy.dataset.tooltip = game.i18n.localize("PF2EAI.Copy");
    copy.innerHTML = `<i class="fa-regular fa-copy"></i>`;
    el.append(copy);
  }
  return el;
}

/** Put text on the clipboard; falls back to a hidden textarea where the Clipboard API is unavailable. */
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  ui.notifications.info(game.i18n.localize("PF2EAI.Copied"));
}

function formatDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(game.i18n.lang, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

/** One row of the saved-conversations list. */
function conversationRow(item, current) {
  const row = document.createElement("div");
  row.className = "conversation";
  if (item.id === current) row.classList.add("current");
  row.dataset.action = "openConversation";
  row.dataset.id = item.id;
  const text = document.createElement("div");
  text.className = "conversation-text";
  const title = document.createElement("div");
  title.className = "conversation-title";
  title.textContent = item.title;
  const when = document.createElement("div");
  when.className = "conversation-date";
  when.textContent = formatDate(item.updated);
  text.append(title, when);
  const remove = document.createElement("a");
  remove.className = "conversation-delete";
  remove.dataset.action = "deleteConversation";
  remove.dataset.id = item.id;
  remove.dataset.tooltip = game.i18n.localize("PF2EAI.Conversations.Delete");
  remove.innerHTML = `<i class="fa-solid fa-trash"></i>`;
  row.append(text, remove);
  return row;
}

const STATUS_CLASS = {
  connected: "ok",
  connecting: "pending",
  disconnected: "pending",
  unconfigured: "bad",
  rejected: "bad",
  replaced: "bad",
};

class AssistantTab extends HandlebarsApplicationMixin(AbstractSidebarTab) {
  static tabName = "pf2eAssistant";

  static DEFAULT_OPTIONS = {
    classes: ["fvtt-pf2e-assistant", "flexcol"],
    // Used by the pop-out window; the sidebar copy has no frame.
    window: { title: "PF2EAI.Title", resizable: true },
    position: { width: 620, height: 760 },
    actions: {
      send: AssistantTab.#onSend,
      stop: AssistantTab.#onStop,
      newChat: AssistantTab.#onNewChat,
      copyMessage: AssistantTab.#onCopyMessage,
      copyChat: AssistantTab.#onCopyChat,
      conversations: AssistantTab.#onConversations,
      openConversation: AssistantTab.#onOpenConversation,
      deleteConversation: AssistantTab.#onDeleteConversation,
      attach: AssistantTab.#onAttach,
      removeAttachment: AssistantTab.#onRemoveAttachment,
      reconnect: AssistantTab.#onReconnect,
      popout: AssistantTab.#onPopout,
    },
  };

  static PARTS = {
    body: { template: `modules/${MODULE_ID}/templates/assistant.hbs` },
  };

  #frame = null;
  /** Keep the chat pinned to its newest message unless the GM scrolled up. */
  #stick = true;
  #resize = null;

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const status = connection.status;
    return Object.assign(context, {
      busy: state.busy,
      attachments: state.attachments,
      showingConversations: state.view === "conversations",
      connected: status === "connected",
      statusText: game.i18n.localize(`PF2EAI.Status.${status}`),
      statusClass: STATUS_CLASS[status] ?? "pending",
      canReconnect: status !== "connected" && status !== "connecting",
      isPopout: this.isPopout,
    });
  }

  _onRender(context, options) {
    super._onRender(context, options);
    this.renderLog();
    this.#watchLog();
    const input = this.element.querySelector("textarea[name=prompt]");
    if (!input) return;
    input.value = state.draft;
    input.addEventListener("input", () => (state.draft = input.value));
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        this.#send();
      }
    });
    if (!state.busy) input.focus();

    const picker = this.element.querySelector("input[name=attachment]");
    picker?.addEventListener("change", async () => {
      for (const file of picker.files) await uploadAttachment(file);
      picker.value = "";
    });
    const body = this.element.querySelector(".fvtt-pf2e-assistant-body");
    body?.addEventListener("dragover", (event) => {
      if (event.dataTransfer?.types?.includes("Files")) event.preventDefault();
    });
    body?.addEventListener("drop", async (event) => {
      if (!event.dataTransfer?.files?.length) return;
      event.preventDefault();
      event.stopPropagation();
      for (const file of event.dataTransfer.files) await uploadAttachment(file);
    });
  }

  static #onPopout() {
    ui.pf2eAssistant?.renderPopout();
  }

  /**
   * The log is often drawn while hidden (an inactive tab after a reload), when
   * it has no height and cannot scroll. Scroll to the newest message whenever
   * it gets its size (tab shown, window opened or resized), unless the GM had
   * scrolled up to read.
   */
  #watchLog() {
    this.#resize?.disconnect();
    const log = this.element?.querySelector(".fvtt-pf2e-assistant-log");
    if (!log) return;
    log.addEventListener("scroll", () => {
      if (log.clientHeight) this.#stick = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
    });
    this.#resize = new ResizeObserver(() => {
      if (this.#stick && state.view !== "conversations") log.scrollTop = log.scrollHeight;
    });
    this.#resize.observe(log);
  }

  _onActivate() {
    super._onActivate?.();
    const log = this.element?.querySelector(".fvtt-pf2e-assistant-log");
    if (log && this.#stick && state.view !== "conversations") {
      requestAnimationFrame(() => (log.scrollTop = log.scrollHeight));
    }
  }

  _onClose(options) {
    this.#resize?.disconnect();
    super._onClose(options);
  }

  /** Rebuild the message list from state. */
  renderLog() {
    const log = this.element?.querySelector(".fvtt-pf2e-assistant-log");
    if (!log) return;
    log.replaceChildren();
    if (state.view === "conversations") return this.#renderConversations(log);
    if (!state.history.length) {
      const empty = document.createElement("div");
      empty.className = "fvtt-pf2e-assistant-empty";
      empty.innerHTML = `<i class="fa-solid fa-hat-wizard"></i><p></p>`;
      empty.querySelector("p").textContent = game.i18n.localize("PF2EAI.Empty");
      log.append(empty);
    }
    state.history.forEach((entry, i) => log.append(bubble(entry, i)));
    if (state.busy && !lastStreaming()) {
      const thinking = document.createElement("div");
      thinking.className = "bubble thinking";
      thinking.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> `;
      thinking.append(game.i18n.localize("PF2EAI.Thinking"));
      log.append(thinking);
    }
    this.#stick = true;
    log.scrollTop = log.scrollHeight;
  }

  /** The saved-conversations list, in place of the chat log. */
  #renderConversations(log) {
    const heading = document.createElement("h3");
    heading.className = "conversations-heading";
    heading.textContent = game.i18n.localize("PF2EAI.Conversations.Title");
    log.append(heading);
    const note = (key) => {
      const p = document.createElement("p");
      p.className = "conversations-note";
      p.textContent = game.i18n.localize(key);
      log.append(p);
    };
    if (state.conversations === null) return note("PF2EAI.Conversations.Loading");
    if (!state.conversations.length) return note("PF2EAI.Conversations.Empty");
    const current = game.settings.get(MODULE_ID, "sessionId");
    for (const item of state.conversations) log.append(conversationRow(item, current));
    const days = game.settings.get(MODULE_ID, "retentionDays");
    if (days > 0) {
      const p = document.createElement("p");
      p.className = "conversations-note";
      p.textContent = game.i18n.format("PF2EAI.Conversations.Retention", { days });
      log.append(p);
    }
  }

  /** Update only the streaming bubble, at most once per frame. */
  updateLastBubble() {
    if (this.#frame) return;
    this.#frame = requestAnimationFrame(() => {
      this.#frame = null;
      const log = this.element?.querySelector(".fvtt-pf2e-assistant-log");
      const index = state.history.length - 1;
      const el = log?.querySelector(`.bubble[data-index="${index}"]`);
      if (!el) return this.renderLog();
      const atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
      el.innerHTML = markdown(state.history[index].text);
      if (atBottom) log.scrollTop = log.scrollHeight;
    });
  }

  #send() {
    let text = state.draft.trim();
    if ((!text && !state.attachments.length) || state.busy) return;
    if (state.attachments.length) {
      const files = state.attachments.map((a) => `- ${a.path}`).join("\n");
      text = `${text || "I've attached a file."}\n\nAttached (in Foundry's data folder):\n${files}`;
    }
    const sessionId = game.settings.get(MODULE_ID, "sessionId");
    if (!connection.chat(text, sessionId)) {
      ui.notifications.warn(game.i18n.localize(`PF2EAI.Status.${connection.status}`));
      return;
    }
    state.history.push({ role: "user", text });
    state.draft = "";
    state.attachments = [];
    state.busy = true;
    saveHistory();
    this.render();
  }

  static #onSend() {
    this.#send();
  }

  static #onAttach() {
    this.element.querySelector("input[name=attachment]")?.click();
  }

  static #onRemoveAttachment(event, target) {
    state.attachments.splice(Number(target.dataset.index), 1);
    this.render();
  }

  static #onCopyMessage(event, target) {
    const entry = state.history[Number(target.dataset.index)];
    if (entry) copyText(entry.text);
  }

  /** The whole conversation as Markdown: GM and Claude messages, tool steps as notes. */
  static #onCopyChat() {
    const lines = [];
    for (const entry of state.history) {
      if (entry.role === "user") lines.push(`**GM:** ${entry.text}`);
      else if (entry.role === "assistant") lines.push(`**Claude:** ${entry.text}`);
      else if (entry.role === "tool") lines.push(`_${entry.text}_`);
      else lines.push(`> ${entry.text}`);
    }
    if (lines.length) copyText(lines.join("\n\n"));
  }

  static #onStop() {
    connection.cancel();
  }

  static #onConversations() {
    if (state.view === "conversations") {
      state.view = "chat";
    } else {
      if (state.busy) return;
      state.view = "conversations";
      state.conversations = null;
      if (!connection.send({ type: "listConversations" })) {
        state.view = "chat";
        ui.notifications.warn(game.i18n.localize(`PF2EAI.Status.${connection.status}`));
      }
    }
    this.render();
  }

  static #onOpenConversation(event, target) {
    if (event.target.closest("[data-action=deleteConversation]")) return;
    const id = target.dataset.id;
    if (!id || state.busy) return;
    if (id === game.settings.get(MODULE_ID, "sessionId") && state.history.length) {
      state.view = "chat";
      return this.render();
    }
    state.conversations = null;
    this.renderLog();
    connection.send({ type: "loadConversation", id });
  }

  static async #onDeleteConversation(event, target) {
    event.stopPropagation();
    const id = target.dataset.id;
    const item = state.conversations?.find((c) => c.id === id);
    if (!item) return;
    const ok = await foundry.applications.api.DialogV2.confirm({
      window: { title: game.i18n.localize("PF2EAI.Conversations.Delete") },
      content: `<p>${game.i18n.format("PF2EAI.Conversations.DeleteConfirm", { title: escapeHtml(item.title) })}</p>`,
    });
    if (!ok) return;
    if (id === game.settings.get(MODULE_ID, "sessionId")) {
      state.history = [];
      await game.settings.set(MODULE_ID, "sessionId", "");
      saveHistory();
    }
    connection.send({ type: "deleteConversation", id });
  }

  static async #onNewChat() {
    if (state.busy) connection.cancel();
    state.view = "chat";
    state.history = [];
    state.busy = false;
    await game.settings.set(MODULE_ID, "sessionId", "");
    saveHistory();
    this.render();
  }

  static #onReconnect() {
    connection.connect();
  }
}

// ---------------------------------------------------------------- setup

Hooks.once("init", () => {
  const reconnect = () => game.user?.isGM && connection.connect();

  game.settings.register(MODULE_ID, "bridgeUrl", {
    name: "PF2EAI.Settings.BridgeUrl.Name",
    hint: "PF2EAI.Settings.BridgeUrl.Hint",
    scope: "client",
    config: true,
    type: String,
    default: "",
    onChange: reconnect,
  });
  game.settings.register(MODULE_ID, "bridgeToken", {
    name: "PF2EAI.Settings.BridgeToken.Name",
    hint: "PF2EAI.Settings.BridgeToken.Hint",
    scope: "client",
    config: true,
    type: String,
    default: "",
    onChange: reconnect,
  });
  game.settings.register(MODULE_ID, "confirmChanges", {
    name: "PF2EAI.Settings.ConfirmChanges.Name",
    hint: "PF2EAI.Settings.ConfirmChanges.Hint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
  });
  game.settings.register(MODULE_ID, "retentionDays", {
    name: "PF2EAI.Settings.Retention.Name",
    hint: "PF2EAI.Settings.Retention.Hint",
    scope: "world",
    config: true,
    type: Number,
    range: { min: 0, max: 365, step: 1 },
    default: 30,
    onChange: (value) => game.user?.isGM && connection.send({ type: "settings", retentionDays: value }),
  });
  game.settings.register(MODULE_ID, "sessionId", {
    scope: "client",
    config: false,
    type: String,
    default: "",
  });
  game.settings.register(MODULE_ID, "history", {
    scope: "client",
    config: false,
    type: Array,
    default: [],
  });

  // Register the sidebar tab, placed just before Settings.
  CONFIG.ui.pf2eAssistant = AssistantTab;
  const tabs = CONFIG.ui.sidebar.TABS;
  const entry = { tooltip: "PF2EAI.Title", icon: "fa-solid fa-hat-wizard", gmOnly: true };
  const reordered = {};
  for (const [key, value] of Object.entries(tabs)) {
    if (key === "settings") reordered.pf2eAssistant = entry;
    reordered[key] = value;
  }
  reordered.pf2eAssistant ??= entry;
  for (const key of Object.keys(tabs)) delete tabs[key];
  Object.assign(tabs, reordered);
});

// "Generate" button next to the bridge token field in Configure Settings.
Hooks.on("renderSettingsConfig", (app, html) => {
  const root = html instanceof HTMLElement ? html : html?.[0];
  const input = root?.querySelector(`input[name="${MODULE_ID}.bridgeToken"]`);
  if (!input || input.parentElement.querySelector(".fvtt-pf2e-assistant-generate")) return;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "fvtt-pf2e-assistant-generate";
  button.innerHTML = `<i class="fa-solid fa-dice"></i> `;
  button.append(game.i18n.localize("PF2EAI.Settings.BridgeToken.Generate"));
  button.addEventListener("click", async () => {
    const bytes = crypto.getRandomValues(new Uint8Array(24));
    input.value = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    input.dispatchEvent(new Event("change", { bubbles: true }));
    try {
      await navigator.clipboard.writeText(input.value);
      ui.notifications.info(game.i18n.localize("PF2EAI.Settings.BridgeToken.Copied"));
    } catch {
      ui.notifications.info(game.i18n.localize("PF2EAI.Settings.BridgeToken.Generated"));
    }
  });
  input.after(button);
});

Hooks.once("ready", () => {
  if (!game.user.isGM) return;
  state.history = (game.settings.get(MODULE_ID, "history") ?? []).map((e) => ({ ...e }));
  connection.connect();
});
