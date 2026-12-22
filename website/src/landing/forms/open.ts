import type { Resource } from "../data";
import type { Opened } from "./types";

/** Buttons that open the window of the chosen row, as a double-click on it does. */
export const OPENS =
  /^(Edit|Edit entry|Modify|View|View certificate|View task|Detail|Show S\.M\.A\.R\.T\..*|Service system log)$/i;

/** Pages that list resources. A double-click there goes to the resource. */
const LISTS = new Set(["search", "members"]);

const namesOf = ({ name, vmid }: Resource) =>
  vmid ? [String(vmid), `${vmid} (${name})`] : [name, `${name} (pt-test)`];

interface Row {
  page: string;
  titles: string[];
  texts: string[];
  /** The recorded window of this row. */
  id?: string;
}

/** What a double-click on a row opens in Proxmox: a window, or the id of a resource to go to. */
export function openedBy(
  { page, titles, texts, id }: Row,
  resources: Resource[]
): Opened | string | null {
  if (id) {
    return { id, kind: "edit" };
  }
  if (LISTS.has(page)) {
    const found = resources.find((item) =>
      namesOf(item).some((name) => texts.slice(0, 2).includes(name))
    );
    return found?.id ?? null;
  }
  if (page === "tasks") {
    const [start = "", end = "", , text = "", status = "OK"] = texts;
    const output = status === "OK" ? undefined : `TASK ERROR: ${status}`;
    return { end, kind: "task", output, start, text };
  }
  if (page === "services") {
    return { kind: "log", name: texts[0] ?? "" };
  }
  if (page === "access-log") {
    const rows = titles
      .map((title, i) => [title, texts[i] ?? ""])
      .filter(([title]) => title);
    rows.splice(-1, 0, ["HTTP version", "1.1"]);
    return { kind: "request", rows: [...rows, ["Size", "463 B"]] };
  }
  return null;
}
