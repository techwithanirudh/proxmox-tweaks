import captured from "../captures/stock.json";
import type { Kind, Resource } from "../data";

/** Something in a cell besides its text. Icons are Font Awesome names, or names of our own drawings. */
export interface RichCell {
  t?: string;
  i?: string;
  /** The icon's color. */
  c?: "dim" | "mid" | "good" | "warn";
  /** Its depth in a tree, from 1. */
  lv?: number;
  /** Set on a tree row that has rows under it. */
  x?: 1;
  /** A checkbox, and whether it is on. */
  on?: 0 | 1;
  tags?: string[];
  /** Icons to press. */
  acts?: string[];
  /** A warning: 1 colors its row, 2 only the cell. */
  w?: 1 | 2;
}

export type Cell = string | RichCell;
export type Row = Cell[] | { group: string };

export interface Column {
  t: string;
  w: number;
  /** Set when it shares the free width. Without it the column is `w` pixels wide. */
  f?: 1;
  a?: "center" | "right";
  s?: "asc" | "desc";
  /** An icon instead of a heading. */
  i?: string;
  /** The heading over this one and the next. */
  g?: string;
  /** Set when long text goes on to the next line. */
  wrap?: 1;
}

export type MenuLine =
  | "-"
  | [label: string, icon: string, off: 0 | 1, id?: string];

export interface Field {
  w: number;
  l?: string;
  ph?: string;
  v?: string;
  k?: "date" | "pick" | "time";
  off?: 1;
}

/** What a toolbar holds. "->" pushes the rest to the right and "|" is a line. */
export type Tool =
  | "->"
  | "|"
  | { b: string; i?: string; off?: 1; menu?: MenuLine[]; split?: 1; w?: number }
  | { seg: string[] }
  | { check: string; on: 0 | 1; after?: 1 }
  | { l: string; plain?: 1 }
  | { f: Field };

export interface Panel {
  title?: string;
  bar?: Tool[];
  cols?: Column[];
  rows?: Row[];
  /** Rows shown once a row is chosen in the panel beside it. */
  pick?: Row[];
  empty?: string;
  text?: string;
  /** Set when the text is grey. */
  dim?: 1;
  /** Set when the text can be edited. */
  edit?: 1;
  /** A note's heading. */
  note?: string;
  /** A big icon with its color and a word under it. */
  badge?: [icon: string, color: string, text: string];
  /** Its height. Without one it takes the room that is left. */
  h?: number;
  wide: number;
  tall?: 1;
  /** Set on a table without a header. */
  bare?: 1;
  frame?: 1;
  /** Set when its rows all have one background. */
  plain?: 1;
  /** Set when lines run down between the columns. */
  rules?: 1;
  /** Set on a tree without branches. */
  flat?: 1;
  /** Set when each row begins with an icon in a column of its own. */
  icons?: 1;
  /** Set when its rows can be dragged by an icon. */
  drag?: 1;
  /** Set when the group headings are pale. */
  soft?: 1;
  /** Which way the button that folds it to its title points. */
  fold?: "up" | "down";
  /** Why it is greyed out. */
  over?: string;
  /** Set on a panel that is greyed out until a row is chosen beside it. */
  mask?: 1;
}

export type Layout =
  | Panel
  | { row: Layout[]; gap?: number; h?: number }
  | { col: Layout[]; gap?: number; h?: number };

export type SideItem = [
  id: string,
  label: string,
  icon: string,
  open?: 0 | 1,
  children?: SideItem[],
];

export interface SideMenu {
  width: number;
  items: SideItem[];
}

interface Captured {
  glyphs: Record<string, string>;
  menus: Record<string, SideMenu>;
  pages: Record<string, Layout | string>;
}

const { glyphs, menus, pages } = captured as unknown as Captured;

export const GLYPHS = glyphs;

const NO_MENU: SideMenu = { items: [], width: 134 };

export const sideMenuOf = ({ id, kind }: { id: string; kind: Kind }) =>
  menus[id === "local" ? "local" : kind] ?? NO_MENU;

/** A page by resource and id. Pages that look the same are stored once, and the others name that one. */
export function layoutOf(id: string, page: string) {
  const found = pages[`${id}#${page}`];
  const target = typeof found === "string" ? pages[found] : found;
  return typeof target === "string" ? undefined : target;
}

export const textOf = (cell: Cell | undefined) =>
  typeof cell === "string" ? cell : (cell?.t ?? "");

export const levelOf = (row: Row) => {
  const first = Array.isArray(row) ? row[0] : undefined;
  return typeof first === "object" ? (first.lv ?? 0) : 0;
};

/** Disk, memory, CPU, uptime, then its share of the node's CPU and memory. */
const NUMBERS: Record<number, string[]> = {
  100: [
    "5.8 %",
    "21.4 %",
    "0.8% of 1 CPU",
    "18:58:51",
    "0.4% of 2 CPUs",
    "0.7 %",
  ],
  101: [
    "14.2 %",
    "58.9 %",
    "2.3% of 1 CPU",
    "18:58:48",
    "1.2% of 2 CPUs",
    "1.9 %",
  ],
  102: [
    "5.8 %",
    "5.4 %",
    "0.1% of 1 CPU",
    "18:58:56",
    "0.0% of 2 CPUs",
    "0.2 %",
  ],
  200: ["", "61.4 %", "3.2% of 1 CPU", "00:00:12", "1.6% of 2 CPUs", "4.0 %"],
};

/** Shows a guest in a resource list as the visitor left it, running or stopped. */
export function liveRow(row: Row, resources: Resource[]): Row {
  if (!Array.isArray(row)) {
    return row;
  }
  const [type, name = "", ...rest] = row;
  const kind = textOf(type);
  const guest = resources.find(
    (item) => item.kind === kind && textOf(name).startsWith(`${item.vmid} (`)
  );
  const numbers = NUMBERS[guest?.vmid ?? 0] ?? (guest?.made && NUMBERS[200]);
  if (!guest || !numbers || typeof type !== "object") {
    return row;
  }
  const values = guest.running ? numbers : ["", "", "", "-", "", ""];
  return [
    { ...type, c: guest.running ? undefined : "dim" },
    `${guest.vmid} (${guest.name})`,
    ...values,
    ...rest.slice(values.length),
  ];
}
