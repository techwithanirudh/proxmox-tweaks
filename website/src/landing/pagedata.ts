import type { Resource } from "./data";
import type { IconName } from "./icon";

/** One table cell: text, or text with how the script draws it (src/scripts/lib/cells.ts). */
export type Cell =
  | string
  | {
      t?: string;
      icon?: IconName;
      /** Grey text. */
      sub?: 1;
      /** Grey text with even digits. */
      num?: 1;
      dot?: string;
      meter?: number;
      badge?: 1 | "warning";
      /** A switch, and whether it is on. */
      on?: boolean | 1;
      /** Its depth in a tree. */
      level?: number;
      /** Set on a tree row that has rows under it. */
      open?: 1;
      acts?: IconName[];
    };

export const textOf = (cell: Cell | undefined) =>
  typeof cell === "string" ? cell : (cell?.t ?? "");

export type Row = Cell[] | { group: string };

export interface Column {
  t: string;
  /** Width in pixels, or the least it may shrink to when `f` is set. */
  w?: number;
  /** Its share of the free width. */
  f?: number;
  sort?: string;
  /** Set when its text lines up on the right. */
  a?: 1;
  /** Set when long text takes more lines instead of being cut off. */
  wrap?: 1;
}

/** Something in a page bar or a filter row. Menu labels end in "~" when off and "!" when they remove something. */
export interface Tool {
  t?: string;
  off?: 1;
  danger?: 1;
  more?: 1;
  menu?: string[];
  seg?: string[];
  find?: string;
  check?: string;
  field?: string;
  pick?: string;
  note?: string;
}

/** A titled block of a page: its bar, and a table, an empty card or text. */
export interface Part {
  title?: string;
  count?: number;
  bar?: Tool[];
  tools?: Tool[];
  line?: string;
  cols?: Column[];
  rows?: Row[];
  /** Rows a checkbox in the bar adds. */
  extra?: Row[];
  /** Rows shown once something is chosen in the block beside this one. */
  pick?: Row[];
  /** Set when the first column's text is medium weight. */
  bold?: 1;
  /** Set on a Name and Value list, which has no header. */
  plain?: 1;
  empty?: [icon: IconName, title: string, hint?: string];
  card?: [title: string, text: string];
  edit?: string;
  w?: number;
}

export interface Page {
  parts: Part[];
  side?: 1;
  banner?: [title: string, text: string];
}

export type Pages = Record<string, Page | string>;

const NONE: Cell = { sub: 1, t: "–" };

/** Shows a guest in a resource list as the visitor left it, running or stopped. */
export function liveRow(row: Row, guests: Resource[]): Row {
  const id = Array.isArray(row) && row.length === 7 ? textOf(row[1]) : "";
  const guest = guests.find((item) => item.vmid && String(item.vmid) === id);
  if (!guest || !Array.isArray(row)) {
    return row;
  }
  const [first = "", number = ""] = row;
  const name =
    typeof first === "object" ? { ...first, t: guest.name } : guest.name;
  if (!guest.running) {
    const stopped: Cell = { dot: "off", sub: 1, t: "Stopped" };
    return [name, number, stopped, NONE, NONE, NONE, NONE];
  }
  const part = (value: number): Cell => ({
    meter: value,
    num: 1,
    t: `${value}%`,
  });
  const running: Cell = { dot: "on", sub: 1, t: "Running" };
  return textOf(row[2]) === "Running"
    ? [name, ...row.slice(1)]
    : [name, number, running, NONE, part(61.4), part(3.2), "00:00"];
}

/** A page by resource and id. Pages that look the same are stored once, and the others name that one. */
export function pageOf(pages: Pages, id: string, page: string) {
  const found = pages[`${id}#${page}`];
  const target = typeof found === "string" ? pages[found] : found;
  return typeof target === "string" ? undefined : target;
}
