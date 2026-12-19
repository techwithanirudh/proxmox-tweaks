import type { Card } from "./empty.ts";

/** What we remember about a table. */
interface Table {
  /** When it was made. Tells its requests from those of other tables. */
  born: number;
  /** Shown when there are no rows. A table without headings has none. */
  card?: Card;
  /** Proxmox greyed the table out, and why. */
  off?: Card;
  /** It shows what is selected in the list beside it. */
  detail?: boolean;
  /** It will not ask for anything, so no rows is an answer. */
  idle?: boolean;
  /** Its columns are ours. */
  planned?: boolean;
  /** One card for each group. Moves the pinned heading. */
  pin?: (groups: Element[]) => void;
  grouped?: boolean;
  /** It had column headings when it was drawn. */
  headings?: boolean;
  /** It has our look. Pickers and tables in dialogs do not. */
  ours?: boolean;
  /** The server has answered. */
  known?: boolean;
  /** Was drawn again to show its empty text. */
  redrawn?: boolean;
  /** Keeps its height while it waits for rows. */
  held?: boolean;
  /** Its columns have been made wide enough. */
  widened?: boolean;
  refit?: () => void;
}

const tables = new WeakMap<object, Table>();

export function tableOf(grid: object): Table {
  let table = tables.get(grid);
  if (!table) {
    table = { born: performance.now() };
    tables.set(grid, table);
  }
  return table;
}
