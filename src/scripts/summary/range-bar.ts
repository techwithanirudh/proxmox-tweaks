import { heading } from "../lib/blocks.ts";
import { esc, icon, on } from "../lib/dom.ts";
import { patch } from "../lib/patch.ts";
import { say } from "../lib/wording.ts";
import { openMenu } from "../shell/menu.ts";
import { slider } from "../shell/slider.ts";

interface Range {
  timeframe: string;
  cf: string;
}

/** Proxmox keeps the choice here, and its graphs read it. */
const KEY = "proxmoxRRDTypeSelection";
const RANGES = [
  { ours: "Last hour", stock: "Hour", timeframe: "hour" },
  { ours: "Last day", stock: "Day", timeframe: "day" },
  { ours: "Last week", stock: "Week", timeframe: "week" },
  { ours: "Last month", stock: "Month", timeframe: "month" },
  { ours: "Last year", stock: "Year", timeframe: "year" },
];
const KINDS = [
  ["MAX", "Maximum"],
  ["AVERAGE", "Average"],
];

const chosen = (): Range =>
  Ext.state.Manager.get(KEY) ?? { cf: "AVERAGE", timeframe: "hour" };

const nameOf = ({ ours, stock }: (typeof RANGES)[number]) =>
  say(ours, gettext(stock));

function barHtml(title: string) {
  const { cf = "AVERAGE", timeframe } = chosen();
  const range = RANGES.find((r) => r.timeframe === timeframe) ?? RANGES[0];
  const kinds = KINDS.map(
    ([kind, text]) =>
      `<button type="button" class="pt-tab" role="tab" data-cf="${kind}" aria-selected="${cf === kind}">${esc(gettext(text))}</button>`
  );
  return heading(
    title,
    `<button type="button" class="pt-select" aria-label="Time range"><span>${esc(nameOf(range))}</span>${icon("ph:caret-up-down")}</button><div class="pt-tabs" role="tablist"><i class="ind"></i>${kinds.join("")}</div>`
  );
}

/** The title above the graphs, with the time they cover. */
export function rangeBar(title: string) {
  const el = document.createElement("div");
  el.className = "pt-section";
  const draw = () => patch(el, barHtml(title));
  const save = (change: Partial<Range>) => {
    const { timeframe, cf } = { ...chosen(), ...change };
    Ext.state.Manager.set(KEY, {
      cf,
      id: timeframe + (cf === "MAX" ? "max" : ""),
      timeframe,
    });
    draw();
  };
  on(el, "click", ({ target }) => {
    const select = target.closest(".pt-select");
    const kind = target.closest("[data-cf]");
    if (select) {
      const { timeframe } = chosen();
      openMenu(
        select,
        RANGES.map((range) => ({
          label: nameOf(range),
          on: range.timeframe === timeframe,
          run: () => save({ timeframe: range.timeframe }),
        }))
      );
    } else if (kind) {
      save({ cf: kind.dataset.cf });
    }
  });
  draw();
  slider(el.querySelector(".pt-tabs") as HTMLElement);
  return el;
}
