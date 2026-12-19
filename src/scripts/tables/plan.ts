import { strip } from "../lib/dom.ts";
import { listOf } from "../lib/ext.ts";
import type { Config } from "../lib/ext.ts";
import { say, sentence } from "../lib/wording.ts";

/** Draws a cell. `stock` is the text Proxmox would show. */
type Cell = (this: any, value: any, record: any, stock: string) => string;

/**
 * A column we want. `field` can name several, for versions of Proxmox that renamed one. Width 0
 * takes the room that is left. Without a cell, Proxmox draws it.
 */
export type PlanColumn = [
  heading: string,
  field: string | string[],
  width: number,
  cell: Cell | null,
  extra?: Config,
];
export type Plan = PlanColumn[];

/** What Proxmox's own renderer makes of a cell, as text. */
function stockText(scope: any, column: Config, args: any[]) {
  const { renderer } = column;
  const [value, meta, ...rest] = args;
  if (!renderer) {
    return strip(value);
  }
  const copy = { ...meta };
  let shown = value;
  try {
    const fn =
      typeof renderer === "string"
        ? (scope.resolveListenerScope?.(scope)?.[renderer] ??
          ((v: unknown) => v))
        : renderer;
    const owner =
      column.scope && column.scope !== "this" ? column.scope : scope;
    shown = fn.call(owner, value, copy, ...rest);
  } catch {
    // A renderer that needs more than it got. The plain value will do.
  }
  if (copy.tdAttr) {
    meta.tdAttr = copy.tdAttr;
  }
  return strip(shown);
}

const headingOf = (column: Config) =>
  sentence(strip(column.text ?? column.header));

function plannedColumn(
  [heading, , width, cell, extra]: PlanColumn,
  field: string,
  stock: Config | undefined
) {
  const column: Config = {
    ...stock,
    align: "left",
    dataIndex: field,
    header: undefined,
    hidden: false,
    maxWidth: undefined,
    menuDisabled: stock?.menuDisabled,
    minWidth: undefined,
    tdCls: "",
    text: say(heading, stock?.text ?? stock?.header),
    ...(width
      ? { flex: undefined, width }
      : { flex: 1, minWidth: 100, width: undefined }),
    ...extra,
  };
  if (cell) {
    column.renderer = function (
      value: any,
      meta: any,
      record: any,
      ...rest: any[]
    ) {
      const args = [value, meta, record, ...rest];
      return cell.call(this, value, record, stockText(this, stock ?? {}, args));
    };
  }
  return column;
}

/** Puts a table's columns in our order. Those we have no place for stay in the menu, hidden. */
export function planColumns(plan: Plan, stock: any): Config[] {
  const all: Config[] = listOf(stock)
    .flatMap((column) =>
      Array.isArray(column.columns) ? column.columns : column
    )
    .map((column) => (column.isComponent ? column.initialConfig : column));
  const has = (field: string) => all.some((c) => c.dataIndex === field);
  const used = new Set<Config>();
  const planned = plan
    .filter(
      ([, field, , , extra]) => !extra?.optional || listOf(field).some(has)
    )
    .map((column) => {
      const fields: string[] = listOf(column[1]);
      const field = fields.find(has) ?? fields[0];
      const same = all.filter((c) => c.dataIndex === field);
      const from = same.find((c) => !used.has(c)) ?? same[0];
      if (from) {
        used.add(from);
      } else {
        console.debug(`[Proxmox Tweaks] no column "${field}" here`);
      }
      return plannedColumn(column, field, from);
    });
  const taken = new Set(planned.map(({ text }) => text));
  const others = all
    .filter((c) => !used.has(c) && c.dataIndex && (c.text || c.header))
    .map((c) => ({
      ...c,
      header: undefined,
      hidden: true,
      text: headingOf(c),
      ...(taken.has(headingOf(c)) ? { hideable: false } : {}),
    }));
  return [...planned, ...others];
}
