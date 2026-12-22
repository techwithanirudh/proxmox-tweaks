import type { Resource, Task } from "./data";
import { asGuest, madeOn, withMade } from "./forms/made";
import { pageOf, textOf } from "./pagedata";
import type { Cell, Page, Pages, Part, Row } from "./pagedata";

/** How an edited cell is written. */
export const SHAPE = {
  none: "–",
  put: (
    cell: Cell | undefined,
    value: string | boolean,
    text: string
  ): Cell => {
    if (typeof cell !== "object") {
      return text;
    }
    return cell.on !== undefined && typeof value === "boolean"
      ? { ...cell, on: value }
      : { ...cell, t: text };
  },
  textOf,
};

const taskRow = ([start, end, text]: Task): Row => [
  { num: 1, t: start },
  { num: 1, t: end },
  { sub: 1, t: "root@pam" },
  text,
  { dot: "on", sub: 1, t: "OK" },
];

const KINDS: Partial<Record<string, string>> = { cube: "lxc", desktop: "qemu" };

const kindOf = (row: Row) => {
  const first = Array.isArray(row) ? row[0] : undefined;
  const icon = typeof first === "object" ? first.icon : undefined;
  return KINDS[icon ?? ""];
};

const guestRow = ({ id, kind, name }: Resource): Row => [
  { icon: kind === "lxc" ? "cube" : "desktop", t: name },
  { num: 1, t: id },
  ...Array.from({ length: 5 }, () => ""),
];

/** What a new guest has on the pages that list what happened to it. */
function pastOf(part: Part, page: string, id: string, tasks: Task[]): Part {
  if (page === "tasks") {
    const own = tasks.filter(([, , text]) => text.includes(` ${id} - `));
    return { ...part, rows: own.map(taskRow) };
  }
  const rows = part.rows?.filter(
    (row) => Array.isArray(row) && textOf(row[0]) === "Now"
  );
  return {
    ...part,
    count: 0,
    empty: part.empty ?? [
      "file",
      "No backups yet",
      "Back up now, or add a schedule under Datacenter.",
    ],
    rows: rows?.map((row) =>
      Array.isArray(row) ? [{ dot: "on", t: "Now" }, ...row.slice(1)] : row
    ),
  };
}

/** A page as it is now: with the guests the visitor made, and for such a guest its own. */
export function pageNow(
  pages: Pages,
  id: string,
  page: string,
  { resources, tasks }: { resources: Resource[]; tasks: Task[] }
): Page | undefined {
  const item = resources.find((other) => other.id === id);
  const found = pageOf(pages, item?.like ?? id, page);
  if (!found) {
    return;
  }
  if (item?.made) {
    const own = asGuest(found, item);
    return /^(backup|snapshot|tasks)$/.test(page)
      ? {
          ...own,
          parts: own.parts.map((part) => pastOf(part, page, id, tasks)),
        }
      : own;
  }
  const made = madeOn(page, id, resources);
  return made.length > 0
    ? {
        ...found,
        parts: found.parts.map((part) => ({
          ...part,
          rows: withMade(part.rows ?? [], made, kindOf, guestRow),
        })),
      }
    : found;
}
