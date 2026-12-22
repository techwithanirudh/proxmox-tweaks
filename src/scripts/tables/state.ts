import type { Card } from "./empty.ts";

interface Table {
  born: number;
  card?: Card;
  first?: { card: Card; text?: string };
  off?: Card;
  detail?: boolean;
  idle?: boolean;
  planned?: boolean;
  pin?: (groups: Element[]) => void;
  grouped?: boolean;
  headings?: boolean;
  ours?: boolean;
  known?: boolean;
  redrawn?: boolean;
  held?: boolean;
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
