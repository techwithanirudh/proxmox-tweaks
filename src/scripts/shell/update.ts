import release from "virtual:release";

import { block } from "../lib/dom.ts";

const KEY = "pt-update";
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const CHANGES = `${release.site}/docs/changelog`;

/** When this browser last looked, and the newest version it saw. */
interface Looked {
  at?: number;
  version?: string;
}

const visit = (url: string) => open(url, "_blank", "noopener,noreferrer");

const newer = (a: string, b: string) =>
  a.localeCompare(b, "en", { numeric: true, sensitivity: "base" }) > 0;

const saved = (): Looked => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {};
  } catch {
    return {};
  }
};
const save = (version?: string) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), version }));
  } catch (error) {
    console.debug("[Proxmox Tweaks] update", error); // full storage must not stop an install
  }
};
let draw = () => {};

export const newVersion = () => {
  const { version = "" } = saved();
  return newer(version, release.version) ? version : "";
};

/**
 * Reads the version out of the file that Install opens. The answer stays text: nothing here runs
 * it.
 */
async function newest() {
  const answer = await fetch(release.script, {
    cache: "no-cache",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(15_000),
  });
  const text = await answer.text();
  const found = text.match(/^\/\/ @version\s+(\d+\.\d+\.\d+)$/m);
  if (!answer.ok || !found) {
    throw new Error(`no version in the answer (${answer.status})`);
  }
  save(found[1]);
  draw();
  return found[1];
}

export async function lookForUpdate() {
  const { at = 0, version } = saved();
  if (!Proxmox.UserName) {
    return;
  }
  draw(); // another tab may have looked
  if (Math.abs(Date.now() - at) < DAY) {
    return;
  }
  save(version); // a server without internet access also asks once a day, not once an hour
  try {
    await newest();
  } catch (error) {
    console.debug("[Proxmox Tweaks] update", error);
  }
}

export function watchUpdates(redraw: () => void) {
  draw = redraw;
  lookForUpdate();
  setInterval(lookForUpdate, HOUR);
}

/**
 * Reloads when the user is back from the manager's install page. The wait skips the moment between
 * the tabs it opens and closes.
 */
function reloadOnReturn(win: Ext.window.Window) {
  const stop = new AbortController();
  let timer: number | undefined;
  const back = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!document.hidden && document.hasFocus() && !win.destroyed) {
        location.reload();
      }
    }, 1000);
  };
  window.addEventListener("focus", back, { signal: stop.signal });
  document.addEventListener("visibilitychange", back, { signal: stop.signal });
  win.on("destroy", () => stop.abort());
}

type Action = "changes" | "close" | "install" | "reload" | "retry";
type Show = (html: string, ...actions: Action[]) => void;

async function check(show: Show) {
  show("<p>Looking for a new version…</p>", "close");
  try {
    const found = await newest();
    if (newer(found, release.version)) {
      show(
        `<p>Version ${found} is available. You have ${release.version}.</p><p>Your script manager shows the new script and asks before it installs it.</p>`,
        "changes",
        "install"
      );
    } else {
      show(`<p>You have the newest version, ${release.version}.</p>`, "close");
    }
  } catch (error) {
    console.warn("[Proxmox Tweaks] update", error);
    show(
      `<p>Could not reach ${new URL(release.site).host}. Check that this browser has internet access.</p>`,
      "close",
      "retry"
    );
  }
}

export function openUpdate() {
  const text = block("pt-update");
  const button = (
    itemId: Action,
    label: string,
    cls: string,
    handler: () => void
  ) => ({ cls, handler, hidden: true, itemId, text: label, xtype: "button" });
  const win: Ext.window.Window = Ext.create("Ext.window.Window", {
    buttons: [
      button("close", gettext("Close"), "pt-dlg-cancel", () => win.close()),
      button("changes", "View changes", "pt-dlg-cancel", () => visit(CHANGES)),
      button("retry", "Try again", "pt-dlg-primary", () => check(show)),
      button("install", "Install", "pt-dlg-primary", () => {
        visit(release.script);
        show(
          "<p>Confirm the update in the tab that opened. Proxmox reloads when you come back here.</p>",
          "close",
          "reload"
        );
        reloadOnReturn(win);
      }),
      button("reload", "Reload now", "pt-dlg-primary", () => location.reload()),
    ],
    items: [text],
    modal: true,
    title: "Update Proxmox Tweaks",
    width: 460,
  });
  const show: Show = (html, ...actions) => {
    if (win.destroyed) {
      return;
    }
    text.setHtml(html);
    for (const action of win.query("button[itemId]")) {
      action.setHidden(!actions.includes(action.itemId as Action));
    }
    win.updateLayout();
    win.center();
  };
  win.show();
  check(show);
}
