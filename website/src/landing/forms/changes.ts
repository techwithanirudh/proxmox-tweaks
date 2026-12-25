import type { Change, Edit, Value } from "./types";

const low = (text: string) => text.trim().toLowerCase();

/** Columns that go by another name in the window. Labels are lower case. */
const COLUMNS: Record<string, string[]> = {
  "dest. port": ["port", "d.port"],
  direction: ["type"],
  directory: ["path or target", "path/target"],
  disconnect: ["disconnected"],
  enable: ["enabled", "on"],
  enabled: ["on"],
  expire: ["expires"],
  group: ["groups"],
  "source port": ["s.port"],
};

/** Rows whose window also changes other rows. */
const SHARED = /^(memory|swap|cores|dns|search domain|(server )?time$)/i;

/** A size in MiB as Proxmox writes it. */
export function sizeOf(mib: string) {
  const value = Number(mib);
  if (!value) {
    return "0 B";
  }
  return value >= 1024
    ? `${(value / 1024).toFixed(2)} GiB`
    : `${value.toFixed(2)} MiB`;
}

/** What a hidden value reads as. */
const HIDDEN = "**********";

const wordOf = (value: Value, empty: string) => {
  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }
  return value || empty;
};

export const coresOf = (sockets: string, cores: string, plural: boolean) => {
  const word = (count: string, name: string) =>
    `${count} ${name}${plural || count !== "1" ? "s" : ""}`;
  return `${Number(sockets) * Number(cores)} (${word(sockets, "socket")}, ${word(cores, "core")})`;
};

/** What Proxmox calls a few settings, and what it writes for a ticked and an unticked box. */
const KEYS: Record<string, [name: string, on: string, off: string]> = {
  backup: ["backup", "", "0"],
  discard: ["discard", "on", ""],
  disconnect: ["link_down", "1", ""],
  enable: ["enable", "1", "0"],
  noreplicate: ["replicate", "0", ""],
  readOnly: ["ro", "1", ""],
};

const CARDS: Record<string, string> = {
  "Intel E1000": "e1000",
  "Intel E1000E": "e1000e",
  "Realtek RTL8139": "rtl8139",
  "VMware vmxnet3": "vmxnet3",
};

/** "Direct sync" as Proxmox saves it: "directsync". A default is not saved at all. */
const codeOf = (to: Value, on: string, off: string) => {
  if (typeof to === "boolean") {
    return to ? on : off;
  }
  if (to.startsWith("Default")) {
    return "";
  }
  return /^[A-Z][a-z]+( [a-z()]+)+$/.test(to)
    ? (/\((.+)\)/.exec(to)?.[1] ?? to.toLowerCase().replaceAll(" ", ""))
    : to;
};

/** Puts one change into a value like "virtio=BC:24:11…,bridge=vmbr0". */
function inList(text: string, { n, from, to }: Change) {
  if (n === "model") {
    return text.replace(/^\w+=/, `${CARDS[String(to)] ?? "virtio"}=`);
  }
  const [name, on, off] = KEYS[n] ?? [n, "1", ""];
  const value = codeOf(to, on, off);
  const parts = text.split(",");
  const at = parts.findIndex((part) => part.startsWith(`${name}=`));
  const old = parts[at] ?? "";
  if (at === -1 && typeof from === "string" && from && text.includes(from)) {
    return text.replace(from, value);
  }
  const kept = parts.filter((_, i) => i !== at);
  if (!value) {
    return kept.join(",");
  }
  const next =
    typeof from === "string" && from && old.includes(from)
      ? old.replace(from, value)
      : `${name}=${value}`;
  return at === -1 ? [...kept, next].join(",") : parts.with(at, next).join(",");
}

const asSize = ({ label, to }: Change) =>
  /MiB/.test(label) && typeof to === "string" ? sizeOf(to) : to;

/** The new text of the value called `name` in a Name and Value list. */
export function valueAfter(
  name: string,
  text: string,
  { changes, ticked, single, values }: Edit,
  empty: string
) {
  const [first] = changes;
  if (!first) {
    return text;
  }
  if (/^\d+ \(\d+ socket/.test(text)) {
    const { sockets, cores } = values;
    return coresOf(String(sockets), String(cores), text.includes("1 sockets"));
  }
  if (text.includes("=")) {
    return changes.reduce(inList, text.replace(/^Default \((.*)\)$/, "$1"));
  }
  if (/\(disabled\)$/i.test(text) && first.to === true) {
    return "Enabled";
  }
  // a window can hold the values of two rows, such as Memory and Swap
  const own = changes.find(({ label }) => low(label).startsWith(low(name)));
  if (own) {
    return wordOf(asSize(own), empty);
  }
  if (single && !/^(server )?time$/i.test(name)) {
    if (/^(En|Dis)abled$/.test(text)) {
      return first.to ? "Enabled" : "Disabled";
    }
    return /password/.test(first.n) && first.to
      ? HIDDEN
      : wordOf(first.to, empty);
  }
  if (ticked) {
    return ticked.join(", ") || empty;
  }
  const known = changes.find(
    ({ from }) => typeof from === "string" && low(from) === low(text)
  );
  if (known) {
    return wordOf(known.to, empty);
  }
  return SHARED.test(name)
    ? text
    : changes
        .map(({ label, to }) => `${label}: ${wordOf(to, empty)}`)
        .join(", ");
}

/** The column a change shows in: the one named like its field, else the one that held its old value. */
export function columnOf(change: Change, titles: string[], texts: string[]) {
  const label = low(change.label);
  const names = new Set([label, ...(COLUMNS[label] ?? [])]);
  const at = titles.findIndex((title) => names.has(low(title)));
  if (at !== -1 || !change.from) {
    return at;
  }
  return texts.findIndex((text) => low(text) === low(String(change.from)));
}

export interface Shape<C> {
  /** What stands in an empty cell. */
  none: string;
  textOf: (cell: C | undefined) => string;
  /** Gives a cell another text, or turns its switch. */
  put: (cell: C | undefined, value: Value, text: string) => C;
}

/** A row as it reads after what the visitor saved in its window. */
export function withEdit<C>(
  row: C[],
  titles: string[],
  edit: Edit,
  { none, textOf, put }: Shape<C>
): C[] {
  const texts = row.map(textOf);
  const next = [...row];
  if (titles.length === 2 && low(titles[1] ?? "") === "value") {
    const text = valueAfter(texts[0] ?? "", texts[1] ?? "", edit, "None");
    next[1] = put(row[1], text, text);
    return next;
  }
  for (const change of edit.changes) {
    const at = columnOf(change, titles, texts);
    if (at !== -1) {
      const text = wordOf(change.to, none);
      // the script writes "Accept" where Proxmox says "ACCEPT"
      const cased =
        change.from !== texts[at] &&
        low(String(change.from)) === low(texts[at] ?? "");
      next[at] = put(
        row[at],
        change.to,
        cased
          ? text.slice(0, 1).toUpperCase() + text.slice(1).toLowerCase()
          : text
      );
    }
  }
  return next;
}
