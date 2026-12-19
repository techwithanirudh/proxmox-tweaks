import {
  attempt,
  block,
  dot,
  esc,
  icon,
  on,
  q,
  strip,
  whenRendered,
} from "../lib/dom.ts";
import { say, sentence } from "../lib/wording.ts";
import { slider } from "./slider.ts";

const KEY = "pt-tasks";
const CLOSED = 48;
const OPEN = 274;
/** What the page above keeps when the tasks are open on a low screen. */
const ABOVE = 250;

const STATE: Record<string, string> = { ok: "on", warning: "warn" };
export const taskState = ({ status }: { status?: string }) =>
  status ? (STATE[Proxmox.Utils.parse_task_status(status)] ?? "error") : "run";

const ENDING: Record<string, () => string> = {
  error: () => say(" failed", ""),
  run: () => say(" running", ""),
};

function newestHtml(task: any) {
  if (!task) {
    return `<span>${say("No recent tasks", gettext("No tasks found"))}</span>`;
  }
  const { type, id, starttime } = task.data;
  const state = taskState(task.data);
  const name = strip(Proxmox.Utils.format_task_description(type, id)).replace(
    / - (\w)/,
    (_, letter) => ` ${letter.toLowerCase()}`
  );
  return `${dot(state === "run" ? "warn" : state)}<span>${esc(name)}${ENDING[state]?.() ?? ""}</span><time>${Ext.Date.format(starttime, "H:i")}</time>`;
}

/** One line with the newest task. A click on it opens the list. */
function closedBar(south: any, open: () => void) {
  const bar = block(
    "pt-tasks",
    `<button type="button"><b>${say("Tasks", gettext("Tasks"))}</b><span class="last"></span>${icon("ph:caret-up", 12, "end")}</button>`,
    { dock: "top", height: CLOSED }
  );
  whenRendered(bar, () => {
    on(bar.el.dom, "click", open);
    const store = q("pveClusterTasks", south)[0].getStore();
    const draw = () =>
      attempt("newest task", () => {
        const newest = bar.el?.dom.querySelector(".last");
        if (newest) {
          newest.innerHTML = newestHtml(store.getAt(0));
        }
      });
    store.on("datachanged", draw);
    store.on("load", draw);
    draw();
  });
  return bar;
}

function openBar(south: any, close: () => void) {
  const bar = block(
    "pt-tasks-head",
    `<div><div class="pt-tabs sm" role="tablist"><i class="ind"></i></div><button type="button" class="pt-btn ghost sm square" aria-label="Collapse" data-qtip="Collapse">${icon("ph:caret-down", 12)}</button></div>`,
    { dock: "top", height: 45, hidden: true }
  );
  whenRendered(bar, () => {
    const row = bar.el.dom.querySelector(".pt-tabs");
    const tabs = south.items.items.map((page: any) => {
      const tab = document.createElement("button");
      tab.type = "button";
      tab.className = "pt-tab";
      tab.role = "tab";
      tab.textContent = sentence(strip(page.title));
      on(tab, "click", () => south.setActiveTab(page));
      row.append(tab);
      return tab;
    });
    const mark = () => {
      const active = south.items.indexOf(south.getActiveTab());
      for (const [i, tab] of tabs.entries()) {
        tab.setAttribute("aria-selected", String(i === active));
      }
    };
    south.on("tabchange", mark);
    mark();
    slider(row);
    on(bar.el.dom.querySelector(".pt-btn"), "click", close);
  });
  return bar;
}

/** These cover the page, not the screen, so a page that gets smaller moves them. */
const recentreInstallers = () => {
  for (const win of q("window")) {
    if (win.hasCls("install-mask") && win.isVisible()) {
      win.zIndexManager?.onContainerResize();
      win.center();
    }
  }
};

/** Proxmox's task panel at the bottom, as one line until you open it. */
export function mountTasks(south: any) {
  const show = (opened: boolean) => {
    Ext.suspendLayouts();
    closed.setHidden(opened);
    open.setHidden(!opened);
    const room = Ext.getBody().getHeight() - ABOVE;
    south.setHeight(opened ? Math.min(OPEN, room) : CLOSED);
    Ext.resumeLayouts(true);
    if (opened) {
      south.getActiveTab()?.updateLayout();
    }
    recentreInstallers();
  };
  const choose = (opened: boolean) => {
    show(opened);
    localStorage.setItem(KEY, opened ? "open" : "");
  };
  const closed = closedBar(south, () => choose(true));
  const open = openBar(south, () => choose(false));
  south.tabBar.hide();
  south.minHeight = 0;
  south.insertDocked(0, [closed, open]);
  south.setHeight(CLOSED);
  if (localStorage.getItem(KEY)) {
    show(true);
  }
}
