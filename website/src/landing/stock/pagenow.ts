import type { Resource, Task } from "../data";
import { asGuest, madeOn, withMade } from "../forms/made";
import { layoutOf, textOf } from "./data";
import type { Cell, Layout, Panel, Row } from "./data";

/** How an edited cell is written. */
export const SHAPE = {
  none: "",
  put: (
    cell: Cell | undefined,
    value: string | boolean,
    text: string
  ): Cell => {
    if (typeof cell !== "object") {
      return /^(true|false)$/.test(cell ?? "") ? String(value) : text;
    }
    if (typeof value === "boolean" && cell.on !== undefined) {
      return { ...cell, on: value ? 1 : 0 };
    }
    return typeof value === "boolean" && /^(check|minus)$/.test(cell.i ?? "")
      ? { ...cell, i: value ? "check" : "minus" }
      : { ...cell, t: text };
  },
  textOf,
};

const taskRow = ([start, end, text]: Task): Row => [
  start,
  end,
  "root@pam",
  text,
  "OK",
  { c: "mid", i: "chevron-right" },
];

const kindOf = (row: Row) => (Array.isArray(row) ? textOf(row[0]) : "");

const guestRow = ({ id, kind, name, tags }: Resource): Row => [
  { i: kind === "lxc" ? "cube" : "desktop", t: kind },
  `${id} (${name})`,
  ...Array.from({ length: 6 }, () => ""),
  tags ? { t: "", tags } : "",
];

/** What a new guest has on the pages that list what happened to it. */
function pastOf(panel: Panel, page: string, id: string, tasks: Task[]): Panel {
  if (page === "tasks") {
    const own = tasks.filter(([, , text]) => text.includes(` ${id} - `));
    return { ...panel, rows: own.map(taskRow) };
  }
  const rows = panel.rows?.flatMap((row): Row[] => {
    const [first, ...rest] = Array.isArray(row) ? row : [];
    return typeof first === "object" && first.t === "NOW"
      ? [[{ ...first, lv: 1 }, ...rest]]
      : [];
  });
  return { ...panel, rows };
}

/** A page as it is now: with the guests the visitor made, and for such a guest its own. */
export function layoutNow(
  id: string,
  page: string,
  { resources, tasks }: { resources: Resource[]; tasks: Task[] }
): Layout | undefined {
  const item = resources.find((other) => other.id === id);
  const found = layoutOf(item?.like ?? id, page);
  if (!found || "row" in found || "col" in found) {
    return found && item ? asGuest(found, item) : found;
  }
  if (item?.made) {
    const own = asGuest(found, item);
    return /^(backup|snapshot|tasks)$/.test(page)
      ? pastOf(own, page, id, tasks)
      : own;
  }
  const made = madeOn(page, id, resources);
  return made.length > 0
    ? { ...found, rows: withMade(found.rows ?? [], made, kindOf, guestRow) }
    : found;
}
