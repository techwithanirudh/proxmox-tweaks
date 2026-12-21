import { strip } from "../lib/dom.ts";
import { listOf } from "../lib/ext.ts";
import type { Config } from "../lib/ext.ts";
import { say, sentence } from "../lib/wording.ts";

/** The grid a cell is drawn in; Ceph's service lists carry their type. */
type Grid = Ext.panel.Table & { type?: string };
interface Meta {
  tdAttr?: string;
}
type Args = [value: unknown, meta: Meta, ...rest: unknown[]];
/** Fields hold values of any type, and each cell names the one it reads. */
type Cell = (
  this: Grid,
  // oxlint-disable-next-line typescript/no-explicit-any -- see above
  value: any,
  record: Ext.data.Model,
  stock: string
) => string;

export type PlanColumn = [
  heading: string,
  field: string | string[],
  width: number,
  cell: Cell | null,
  extra?: Config,
];
export type Plan = PlanColumn[];

function stockText(scope: Grid, column: Config, args: Args) {
  const { renderer } = column;
  const [value, meta, ...rest] = args;
  if (!renderer) {
    return strip(value);
  }
  const copy = { ...meta };
  let shown: unknown;
  try {
    const fn =
      typeof renderer === "string"
        ? ((scope.resolveListenerScope?.(scope) as Config)?.[renderer] ??
          ((v: unknown) => v))
        : renderer;
    const owner =
      column.scope && column.scope !== "this" ? column.scope : scope;
    shown = fn.call(owner, value, copy, ...rest);
  } catch {
    shown = value;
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
      this: Grid,
      value: unknown,
      meta: Meta,
      record: Ext.data.Model,
      ...rest: unknown[]
    ) {
      const args: Args = [value, meta, record, ...rest];
      return cell.call(this, value, record, stockText(this, stock ?? {}, args));
    };
  }
  return column;
}

export function planColumns(plan: Plan, stock?: Config | Config[]): Config[] {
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
