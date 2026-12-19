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

/** Column headings are never cut off. The first and last have more space beside them. */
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
      if (part.width < least) {
        part.width = least;
      }
    }
  }
}

const textWidth = (el: Element) => {
  const range = document.createRange();
  range.selectNodeContents(el);
  return range.getBoundingClientRect().width;
};

/** How many pixels a column lacks to show its heading and all its cells. */
export function lacks(grid: any, column: any, padding: number) {
  const heading = column.titleEl?.dom.querySelector(
    ".x-column-header-text-inner"
  );
  const cells: Element[] = [
    ...grid
      .getView()
      .el.dom.querySelectorAll(
        `.x-grid-cell-${column.id} > .x-grid-cell-inner`
      ),
  ];
  return Math.ceil(
    Math.max(
      0,
      heading ? textWidth(heading) + padding - column.getWidth() : 0,
      ...cells.map((cell) => cell.scrollWidth - cell.clientWidth)
    )
  );
}

export const setWidth = (column: any, width: number) => {
  column.flex = null;
  column.setWidth(width);
};

/** A table would save widths we set as if the user had. */
function withoutSaving(grid: any, change: () => void) {
  const { stateful } = grid;
  grid.stateful = false;
  Ext.defer(() => {
    grid.stateful = stateful;
  }, 500);
  Ext.suspendLayouts();
  change();
  Ext.resumeLayouts(true);
}

/** Gives the room of the widest column to those that cut off their text. Happens once. */
export function widen(grid: any) {
  const table = tableOf(grid);
  const room = grid.body.getWidth();
  const drawn = grid.getView().getNodes().length && room && room <= innerWidth;
  if (table.widened || !drawn) {
    return;
  }
  const columns: any[] = grid.headerCt.getVisibleGridColumns();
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
      const edge = column === columns[0] || column === columns.at(-1);
      const more = lacks(grid, column, edge ? 32 : 24);
      if (more > 0 && spare > 0) {
        const extra = Math.min(more + 2, spare, MOST);
        spare -= extra;
        setWidth(column, column.getWidth() + extra);
      }
    }
  });
}
