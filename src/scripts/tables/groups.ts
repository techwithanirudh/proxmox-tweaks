import { esc } from "../lib/dom.ts";
import type { Plan } from "./plan.ts";
import { tableOf } from "./state.ts";

const HEADING = 72;
const FIRST = /proxmox|pve/i;

function headingHtml(plan: Plan) {
  const shown = plan.filter(([, , , , extra]) => !extra?.hidden);
  const tracks = shown.map(([, , width, , { flex = 1, minWidth = 100 } = {}]) =>
    width ? `${width}px` : `minmax(${minWidth}px, ${flex}fr)`
  );
  const names = shown.map(
    ([name, field]) => `<span data-key="${field}">${esc(name)}</span>`
  );
  return `<div class="pt-group"><i></i><b>{name:htmlEncode}</b><div class="cols" style="grid-template-columns:${tracks.join(" ")}">${names.join("")}</div></div>`;
}

const isGrouping = (feature: any) =>
  feature.ftype === "grouping" || feature instanceof Ext.grid.feature.Grouping;

/** Draws each group as a card of its own, with the column headings in it. */
export function groupCards(grid: any, plan: Plan) {
  const settings = { collapsible: false, groupHeaderTpl: headingHtml(plan) };
  grid.features = Ext.Array.from<any>(grid.features).map((feature) => {
    if (!isGrouping(feature)) {
      return feature;
    }
    return feature.isFeature
      ? Object.assign(feature, settings)
      : { ...feature, ...settings };
  });
  grid.hideHeaders = true;
  tableOf(grid).grouped = true;
}

const sortBy = (grid: any, field?: string) => {
  const column = grid.headerCt.items.findBy((c: any) => c.dataIndex === field);
  if (field && column?.sortable) {
    column.sort();
  }
};

/** Proxmox's own packages and repositories come first. */
export function orderGroups(grid: any) {
  const store = grid.getStore();
  const field = store.getGrouper?.()?.getProperty?.();
  if (!field) {
    return;
  }
  store.setGrouper({
    property: field,
    sorterFn: (a: any, b: any) => {
      const [x, y] = [a, b].map((record) => String(record.get(field)));
      return (
        Number(FIRST.test(y)) - Number(FIRST.test(x)) || x.localeCompare(y)
      );
    },
  });
  grid.on("afterrender", () =>
    grid
      .getView()
      .el.on(
        "click",
        (_: unknown, target: HTMLElement) => sortBy(grid, target.dataset.key),
        null,
        { delegate: ".pt-group [data-key]" }
      )
  );
}

/** Keeps a copy of the current group's heading at the top, and lets the next one push it away. */
function pinHeadings(grid: any) {
  const view = grid.getView().el.dom;
  const box = document.createElement("div");
  box.className = "pt-pin";
  const inner = document.createElement("div");
  box.append(inner);
  grid.body.dom.append(box);

  let headings: { el: Element; top: number }[] = [];
  let shown: Element | undefined;
  const place = () => {
    const { scrollTop } = view;
    const i = headings.findLastIndex(({ top }) => top <= scrollTop);
    const at = Math.max(0, i);
    const current = headings[at]?.el;
    if (!current) {
      return;
    }
    if (shown !== current) {
      shown = current;
      inner.replaceChildren(current.cloneNode(true));
    }
    const next = headings[at + 1];
    inner.style.transform = next
      ? `translateY(${Math.min(0, next.top - scrollTop - HEADING)}px)`
      : "";
  };
  view.addEventListener("scroll", place, { passive: true });
  box.addEventListener("click", ({ target }) =>
    sortBy(grid, (target as HTMLElement).dataset.key)
  );

  return (groups: Element[]) => {
    const start = view.getBoundingClientRect().top + 2 - view.scrollTop;
    headings = groups.map((el) => ({
      el,
      top: Math.round(el.getBoundingClientRect().top - start),
    }));
    box.hidden = !groups.length || view.scrollHeight <= view.clientHeight + 1;
    box.style.right = `${view.offsetWidth - view.clientWidth - 2}px`;
    place();
  };
}

/** Draws the border of each group down to its last row, then pins the headings. */
export function placeGroups(grid: any, rows: Element | null) {
  const groups = [...(rows?.querySelectorAll<HTMLElement>(".pt-group") ?? [])];
  const end = rows?.getBoundingClientRect().bottom ?? 0;
  for (const [i, group] of groups.entries()) {
    const next = groups[i + 1]?.closest(".x-group-hd-container");
    const bottom = next?.getBoundingClientRect().top ?? end;
    const height = bottom - group.getBoundingClientRect().top;
    group.style.setProperty("--h", `${height}px`);
  }
  const table = tableOf(grid);
  table.pin ??= pinHeadings(grid);
  table.pin(groups);
}
