import { attempt } from "../lib/dom.ts";
import { asking } from "../lib/loading.ts";
import { clearSkeleton, remember, tableSkeleton } from "../lib/skeleton.ts";
import { card } from "./empty.ts";
import { placeGroups } from "./groups.ts";
import { tableOf } from "./state.ts";
import { widen } from "./widths.ts";

const layoutSoon = (grid: Ext.panel.Table) =>
  Ext.defer(() => {
    if (!grid.destroyed) {
      grid.updateLayout();
    }
  }, 1);

export function showWaiting(grid: Ext.panel.Table) {
  const table = tableOf(grid);
  const height = tableSkeleton(grid);
  if (grid.hasCls("pt-auto") && height && !table.held) {
    table.held = true;
    grid.setMinHeight(height + 20);
  }
}

export function stopWaiting(grid: Ext.panel.Table) {
  if (!grid.hasCls("pt-wait")) {
    return;
  }
  grid.removeCls("pt-wait");
  clearSkeleton(grid.el.dom);
  if (tableOf(grid).held) {
    grid.setMinHeight(0);
  }
}

function hasLoaded(grid: Ext.panel.Table) {
  const store = grid.getStore?.();
  if (store?.isLoading?.()) {
    return false;
  }
  return (
    (store?.isLoaded?.() ?? true) ||
    !!grid.getView().el.dom.querySelector(".x-grid-empty, .pt-empty-card")
  );
}

function showCard(grid: Ext.panel.Table) {
  const { card: own, off } = tableOf(grid);
  const view = grid.getView();
  if (view.el.dom.querySelector(".pt-empty-card")) {
    return;
  }
  const html = card(
    off ?? own ?? ["ph:tray", "Nothing here yet"],
    off ? "off" : ""
  );
  // Ext measures its own empty text, and removes it when rows arrive.
  const [first, ...extra] = view.el.dom.querySelectorAll(".x-grid-empty");
  for (const el of extra) {
    el.remove();
  }
  if (first) {
    first.innerHTML = html;
  } else {
    const el = view.el.insertHtml("beforeEnd", html);
    if (!off) {
      view.emptyEl = el;
    }
  }
  if (grid.hasCls("pt-auto")) {
    layoutSoon(grid);
  }
}

function hideLoneHeading(grid: Ext.panel.Table, rows: Element) {
  const headings = rows.querySelectorAll(".x-grid-group-hd");
  const row = headings[0]?.closest("tr");
  if (
    headings.length === 1 &&
    /^\s*\(/.test(headings[0].textContent ?? "") &&
    row &&
    !row.hidden
  ) {
    row.hidden = true;
    layoutSoon(grid);
  }
}

function isUnsure(grid: Ext.panel.Table) {
  const table = tableOf(grid);
  const unsure = !table.off && !table.known && asking(table.born);
  table.known ||= !unsure;
  return unsure;
}

function isEmpty(grid: Ext.panel.Table, count: number, loaded: boolean) {
  const table = tableOf(grid);
  const idle = !!table.idle && !grid.getStore?.()?.isLoading?.();
  return !!table.off || (!count && ((loaded && !!table.card) || idle));
}

function placeCards(grid: Ext.panel.Table, empty: boolean) {
  if (empty) {
    showCard(grid);
  }
  if (!tableOf(grid).off) {
    for (const el of grid
      .getView()
      .el.dom.querySelectorAll(".pt-empty-card.off")) {
      el.remove();
    }
  }
}

function markEmpty(grid: Ext.panel.Table, empty: boolean) {
  const table = tableOf(grid);
  grid.el.toggleCls("pt-empty", empty);
  grid.el.toggleCls("pt-static", !!table.off);
  if (table.headings && grid.getHideHeaders() !== empty) {
    grid.setHideHeaders(empty);
  }
}

function arrangeGroups(grid: Ext.panel.Table, rows: Element | null) {
  if (tableOf(grid).grouped) {
    attempt("group headings", () => placeGroups(grid, rows));
  } else if (rows) {
    hideLoneHeading(grid, rows);
  }
}

function drawOnce(grid: Ext.panel.Table) {
  const table = tableOf(grid);
  const view = grid.getView();
  if (!view.refreshCounter && !table.redrawn) {
    table.redrawn = true;
    view.refresh();
  }
}

function holdHeight(
  grid: Ext.panel.Table,
  count: number,
  rows: Element | null
) {
  const height = rows ? Math.ceil(rows.getBoundingClientRect().height) : 0;
  grid.body.dom.style.setProperty("--pt-rows", height ? `${height}px` : "none");
  if (height) {
    remember(grid, count, height);
  }
}

const drawsRowsBeforeAnswer = (grid: Ext.panel.Table) =>
  grid.xtype === "pveCiPanel";

export function fit(grid: Ext.panel.Table) {
  if (grid.destroyed || !grid.body?.dom) {
    return;
  }
  const view = grid.getView();
  const rows = view.el?.dom?.querySelector(".x-grid-item-container") ?? null;
  const count = view.getNodes().length;
  const loaded = hasLoaded(grid);
  if (!count && loaded) {
    drawOnce(grid);
  }
  const unsure = isUnsure(grid);
  grid.el.toggleCls("pt-asking", unsure);
  if (unsure && (!count || drawsRowsBeforeAnswer(grid))) {
    return;
  }

  const empty = isEmpty(grid, count, loaded);
  placeCards(grid, empty);
  if (count || empty || loaded) {
    stopWaiting(grid);
  }
  markEmpty(grid, empty);
  arrangeGroups(grid, rows);
  const filled = count > 0 && !empty;
  if (filled && !tableOf(grid).planned) {
    attempt("widths", () => widen(grid));
  }
  holdHeight(grid, count, filled ? rows : null);
}
