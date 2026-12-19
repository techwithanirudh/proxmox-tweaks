import { attempt, on, whenRendered } from "../lib/dom.ts";
import { labelFields } from "../tables/filter-fields.ts";
import { logBar, wireFilters, wireTabs } from "./bar.ts";
import { drawRows } from "./lines.ts";
import { noteRows, noteText } from "./notes.ts";

const LINE = 24;
const STOCK_EMPTY = "nothing logged or no timespan selected";

/** Proxmox hides these by itself, and would show them again. */
const unbind = (cmp: any) => cmp.getBind?.()?.hidden?.destroy();

/** Proxmox's toolbars become popovers that our bar opens. */
function hideToolbars(dates: any, toolbars: any[]) {
  const replaced = "segmentedbutton,tbfill,button[enableToggle]";
  for (const item of dates.query(replaced)) {
    unbind(item);
    item.hide();
  }
  for (const toolbar of toolbars) {
    unbind(toolbar);
    toolbar.overlay = true;
    toolbar.addCls("pt-pop");
    toolbar.hide();
    attempt("log filters", () => labelFields(toolbar));
  }
}

/** Searches the lines on screen, and draws the journal's own text without its line breaks. */
function wireRows(page: any, content: any, input: HTMLInputElement) {
  const rows = (): HTMLElement[] => {
    const body = page.lookup?.("content")?.el?.dom ?? page.body.dom;
    return [...body.querySelectorAll(".row")];
  };
  const note = noteRows(page, page.getController(), rows);
  const find = () => {
    const wanted = page.ptFind;
    for (const row of rows()) {
      row.hidden = !!wanted && !row.textContent?.toLowerCase().includes(wanted);
    }
    note();
  };
  on(input, "input", () => {
    page.ptFind = input.value.toLowerCase();
    find();
  });
  const { update } = content;
  content.update = function (html: string) {
    const text = html === STOCK_EMPTY ? "" : String(html);
    update.call(this, text.replaceAll("<br>", ""));
    if (page.ptFind) {
      find();
    } else {
      note();
    }
  };
}

/** `plain` is a log of plain text, such as a task's output. Others are the journal. */
export function mountLog(page: any, name?: string, plain?: boolean) {
  const controller = page.getController();
  const model = page.getViewModel();
  page.addCls(plain ? "pt-log pt-log-plain" : "pt-log");
  page.lineHeight = LINE; // Proxmox works out which lines to load from this
  if (!model.get("submitFormat")) {
    model.set("submitFormat", "Y-m-d"); // the Ceph log windows have none, so choosing dates throws
  }
  if (!plain) {
    drawRows(controller);
  } else if (!name && !page.log_select_timespan) {
    whenRendered(page, () =>
      attempt("log", () =>
        noteText(page, controller, controller.lookup("content"))
      )
    );
    return;
  }
  const toolbars = page.getDockedItems("toolbar");
  const [dates, filters] = toolbars;
  const dated = !model.get("hide_timespan");
  const bar = logBar({ dated, name, plain });
  page.insertDocked(0, bar);
  hideToolbars(dates, toolbars);
  whenRendered(bar, () =>
    attempt("log bar", () => {
      const el = bar.el.dom;
      const content = controller.lookup("content");
      wireTabs(el, page, dates);
      wireFilters(el.querySelector(".square"), page, filters);
      if (plain) {
        noteText(page, controller, content);
      } else {
        wireRows(page, content, el.querySelector("input"));
      }
    })
  );
}
