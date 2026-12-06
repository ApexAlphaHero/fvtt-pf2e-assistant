// Allow/Deny dialog shown before Claude changes the world.
import { MODULE_ID } from "./constants.js";

const MAX_DETAIL = 4000;

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Ask the GM to approve a change. Resolves true only on Allow; closing the
 * dialog, Deny, or no answer before the deadline all resolve false.
 * @param {string} title     What Claude wants to do, e.g. "Update Tile"
 * @param {string} reason    Claude's one-sentence reason
 * @param {unknown} details  The exact change, shown as JSON
 * @param {number} [timeoutMs] Bridge deadline for this call
 */
export function confirmChange(title, reason, details, timeoutMs = 300000) {
  if (!game.settings.get(MODULE_ID, "confirmChanges")) return Promise.resolve(true);

  let json = JSON.stringify(details, null, 2) ?? "";
  if (json.length > MAX_DETAIL) json = `${json.slice(0, MAX_DETAIL)}\n… (${json.length} characters in total)`;

  const content = `
    <div class="fvtt-pf2e-assistant-confirm">
      <p class="reason"><i class="fa-solid fa-hat-wizard"></i> ${escapeHtml(reason || "(no reason given)")}</p>
      <pre>${escapeHtml(json)}</pre>
    </div>`;

  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      Hooks.off("closeDialogV2", hookId);
      resolve(value);
    };

    const dialog = new foundry.applications.api.DialogV2({
      window: { title: `Claude: ${title}`, icon: "fa-solid fa-hat-wizard" },
      position: { width: 520 },
      content,
      buttons: [
        { action: "allow", label: "Allow", icon: "fa-solid fa-check" },
        { action: "deny", label: "Deny", icon: "fa-solid fa-xmark", default: true },
      ],
      submit: async (result) => finish(result === "allow"),
    });
    // Closing the window without a button counts as Deny. (DialogV2 calls
    // submit before it closes, so Allow is settled first.)
    dialog.addEventListener?.("close", () => finish(false));
    const hookId = Hooks.on("closeDialogV2", (app) => app === dialog && finish(false));

    // Deny shortly before the bridge gives up, so a late click can never
    // apply a change Claude was already told had failed.
    const timer = setTimeout(() => {
      finish(false);
      dialog.close();
    }, Math.max(10000, timeoutMs - 15000));

    dialog.render({ force: true });
  });
}
