import { strip } from "../lib/dom.ts";
import type { Config } from "../lib/ext.ts";
import { tableOf } from "./state.ts";

const FILLER = 160;
const MOST = 260;

const ruler = document.createElement("canvas").getContext("2d");

function widthOf(text: string) {
  if (!ruler) {
    return 0;
  }
  ruler.font = '500 13px "Inter Variable", system-ui';
  return ruler.measureText(text).width * 1.02;
}

export function fitHeadings(columns: Config[]) {
  const shown = columns.filter((c) => !c.hidden);
  for (const column of columns) {
    if (column.isComponent) {
      continue;
    }
    for (const part of column.columns ?? [column]) {
      const edge = part === shown[0] || part === shown.at(-1);
      const heading = strip(part.text ?? part.header ?? "");
      if (!heading || part.xtype === "actioncolumn" || part.isComponent) {
        continue;
      }
      const least = Math.ceil(widthOf(heading)) + (edge ? 34 : 26);
      part.minWidth = Math.max(part.minWidth ?? 0, least);
      if (!part.flex) {
        part.width = Math.max(part.width ?? 100, least);
      }
    }
  }
}

type Column = Ext.grid.column.Column;

export function lacks(grid: Ext.panel.Table, column: Column) {
  const cells: Element[] = grid.getView().getHeaderCells(column);
  return Math.max(
    0,
    ...cells.map((cell) => cell.scrollWidth - cell.clientWidth)
  );
}

/** Null flex hands the width back to the column. */
type Sized = Pick<Column, "setWidth"> & { flex?: number | null };

export const setWidth = (column: Sized, width: number) => {
  column.flex = null;
  column.setWidth(width);
};

function withoutSaving(grid: Ext.panel.Table, change: () => void) {
  const { stateful } = grid;
  grid.stateful = false;
  Ext.defer(() => {
    grid.stateful = stateful;
  }, 500);
  Ext.suspendLayouts();
  change();
  Ext.resumeLayouts(true);
}

export function widen(grid: Ext.panel.Table) {
  const table = tableOf(grid);
  const room = grid.body.getWidth();
  const drawn = grid.getView().getNodes().length && room && room <= innerWidth;
  if (table.widened || !drawn) {
    return;
  }
  const columns: Column[] = grid.headerCt.getVisibleGridColumns();
  const total = columns.reduce((sum, column) => sum + column.getWidth(), 0);
  if (total > room + 40) {
    return;
  }
  table.widened = true;
  const [filler] = columns
    .filter((column) => column.flex)
    .sort((a, b) => b.getWidth() - a.getWidth());
  let spare = filler ? filler.getWidth() - FILLER : room - total;
  withoutSaving(grid, () => {
    const others = columns.filter((column) => column !== filler);
    for (const column of others) {
      if (column.flex) {
        setWidth(column, column.getWidth());
      }
    }
    for (const column of others) {
      const more = lacks(grid, column);
      if (more > 0 && spare > 0) {
        const extra = Math.min(more + 2, spare, MOST);
        spare -= extra;
        setWidth(column, column.getWidth() + extra);
      }
    }
  });
}
