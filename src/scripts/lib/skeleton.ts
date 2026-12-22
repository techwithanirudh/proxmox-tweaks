const SHARES = [62, 84, 48, 72, 56, 90, 40];
const seen = new Map<string, { count: number; height: number }>();

interface Column {
  at: number;
  room: number;
  end?: boolean;
}

const bar = (seed: number, room: number) =>
  `<i style="width:${Math.round(Math.min(room, 240) * (SHARES[seed % SHARES.length] / 100))}px"></i>`;

const rows = (cols: Column[], count: number, height: number) =>
  Array.from(
    { length: count },
    (_, r) =>
      `<div style="height:${height}px">${cols
        .map(
          ({ at, room, end }, c) =>
            `<span style="left:${at}px;width:${room}px"${end ? ' class="end"' : ""}>${bar(r * 3 + c, room)}</span>`
        )
        .join("")}</div>`
  ).join("");

type Placed = HTMLElement & { ptHtml?: string };
type GridColumn = Ext.grid.column.Column;

function place(root: Element, html: string, at = "") {
  let el = root.querySelector<Placed>(":scope > .pt-skeleton");
  if (!el) {
    el = document.createElement("div");
    el.className = "pt-skeleton";
    el.setAttribute("aria-hidden", "true");
    root.append(el);
  }
  el.style.cssText = at;
  if (el.ptHtml !== html) {
    el.ptHtml = html;
    el.innerHTML = html;
  }
}

export const clearSkeleton = (root: Element) =>
  root.querySelector(":scope > .pt-skeleton")?.remove();

const keyOf = (grid: Ext.panel.Table) => `${grid.xtype} ${grid.itemId ?? ""}`;

export const remember = (
  grid: Ext.panel.Table,
  count: number,
  height: number
) => seen.set(keyOf(grid), { count, height: height / count });

export function tableSkeleton(grid: Ext.panel.Table) {
  const root = grid.el.dom;
  const box = root.getBoundingClientRect();
  const head = grid.headerCt.el.dom.getBoundingClientRect();
  const pane = (grid.up("#content") ?? grid).el.dom.getBoundingClientRect();
  if (!head.width) {
    return;
  }
  const last = seen.get(keyOf(grid)) ?? { count: 4, height: 40 };
  const height = Math.min(last.height, 96);
  const fits = Math.floor((pane.bottom - head.bottom - 20) / height);
  const count = Math.max(1, Math.min(last.count, fits));
  const cols = grid.headerCt
    .getGridColumns()
    .filter((c: GridColumn) => !c.hidden && c.el)
    .map((c: GridColumn, i: number) => {
      const pad = i ? 12 : 20;
      return {
        at: c.el.dom.getBoundingClientRect().left - head.left + pad,
        room: c.getWidth() - pad - 12,
        end: /right|end/.test(c.align),
      };
    })
    .filter((c: Column) => c.room > 12);
  place(
    root,
    rows(cols, count, height),
    `top:${head.bottom - box.top}px;left:${head.left - box.left}px;width:${head.width}px`
  );
  return head.bottom - box.top + count * height;
}

export const textSkeleton = (box: Element) =>
  place(box, rows([{ at: 20, room: 240 }], 3, 24), "top:16px;left:0;right:0");

export const logSkeleton = (box: Element) =>
  place(
    box,
    rows(
      [
        { at: 20, room: 128 },
        { at: 180, room: 160 },
        { at: 372, room: 240 },
      ],
      12,
      24
    ),
    "top:16px;left:0;right:0"
  );
