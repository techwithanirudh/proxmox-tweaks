import { block, esc, icon, on, tip } from "../lib/dom.ts";
import { say } from "../lib/wording.ts";
import { slider } from "../shell/slider.ts";
import { popover } from "./popover.ts";

interface Settings {
  name?: string;
  /** A log of plain text can't be searched or filtered. */
  plain?: boolean;
  /** There are dates to choose from. */
  dated: boolean;
}

function barHtml({ name, plain, dated }: Settings) {
  const more = say("More filters", "Filter");
  const find = say("Filter", gettext("Search"));
  const tab = (text: string, attrs: string) =>
    `<button type="button" class="pt-tab" role="tab" ${attrs}>${text}</button>`;
  return [
    name ? `<h2>${esc(name)}</h2>` : "",
    `<button type="button" class="pt-btn square" ${plain ? "hidden " : ""}aria-label="${more}" ${tip(more)}>${icon("ph:sliders-horizontal", 14)}</button>`,
    `<label class="pt-input"${plain ? " hidden" : ""}>${icon("ph:magnifying-glass", 18)}<input type="text" placeholder="${find}" aria-label="${find}"></label>`,
    `<div class="pt-tabs" role="tablist"${dated ? "" : " hidden"}><i class="ind"></i>`,
    tab("Live", 'data-live="1"'),
    tab(say("Time span", gettext("Select Timespan")), 'aria-haspopup="dialog"'),
    "</div>",
  ].join("");
}

export function logBar(settings: Settings) {
  const bar = block("pt-logbar", barHtml(settings), {
    dock: "top",
    height: settings.name ? 72 : 50,
  });
  if (!settings.name) {
    bar.addCls("pt-logbar-window");
  }
  return bar;
}

/** Live, or a time span chosen in Proxmox's own toolbar, which opens as a popover. */
export function wireTabs(el: HTMLElement, page: any, dates: any) {
  const controller = page.getController();
  const model = page.getViewModel();
  const [live, span] = el.querySelectorAll<HTMLElement>(".pt-tab");
  const days = dates.query("datefield");
  const idle = span.textContent ?? "";
  slider(el.querySelector(".pt-tabs") as HTMLElement);

  const range = () => {
    const chosen = days.map((field: any) => field.getValue());
    if (chosen.length !== 2 || !chosen.every(Boolean)) {
      return idle;
    }
    const texts = chosen.map((day: Date) => Ext.Date.format(day, "M j"));
    return [...new Set(texts)].join(" – ");
  };
  const mark = () => {
    const isLive = !!model.get("livemode");
    live.setAttribute("aria-selected", String(isLive));
    span.setAttribute("aria-selected", String(!isLive));
    span.innerHTML = isLive
      ? esc(idle)
      : `${esc(range())}${icon("ph:caret-down", 12, "dim")}`;
  };
  const pick = popover(dates, span, mark);

  on(live, "click", () => {
    controller.onLiveMode();
    mark();
  });
  on(span, "click", () => {
    if (model.get("livemode")) {
      controller.onTimespan();
      mark();
    }
    pick();
  });
  for (const button of dates.query("button")) {
    if (!button.hidden) {
      button.addCls("pt-dlg-primary");
      button.on("click", () => {
        pick(false);
        mark();
      });
    }
  }
  mark();
}

/** Opens Proxmox's filters in a popover. The button shows how many are in use. */
export function wireFilters(button: HTMLElement, page: any, filters?: any) {
  if (!filters) {
    button.hidden = true;
    return;
  }
  const toggle = popover(filters, button);
  on(button, "click", () => toggle());
  const fields = filters.query("field");
  const count = () => {
    const used = fields.filter((field: any) => {
      const value = field.getValue();
      return value && value !== "__all__" && value !== page.unit;
    }).length;
    button.classList.toggle("on", used > 0);
    button.dataset.n = used ? String(used) : "";
  };
  for (const field of fields) {
    field.on("change", count);
  }
  count();
}
