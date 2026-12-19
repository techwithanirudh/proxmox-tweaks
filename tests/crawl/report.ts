// Groups what the crawl found, so one cause is one line.
import { readFileSync } from "node:fs";

export interface Fault {
  type: string;
  what: string;
  text: string;
  note: string;
}
export interface Line {
  job?: string;
  at?: string;
  shot?: string;
  page?: boolean;
  dialog?: string;
  inside?: string;
  done?: string;
  found?: Fault[];
  notes?: { at: string; found: Fault[] }[];
  errs?: string[];
  blocked?: string[];
  [trouble: string]: unknown;
}

// What stopped the crawl itself, rather than something it saw.
const TROUBLE = ["crash", "err", "gaveUp", "skipped", "gone"];
const STATES =
  /\.x-(?:grid-item-(?:alt|over|focused|selected)|btn-over|boundlist-(?:selected|item-over)|item-selected)/g;
const plain = (text: string) => text.replaceAll(/\d+/g, "#");

const textOf = ({ note, text, type }: Fault) => {
  if (type === "error") {
    return plain(note).slice(0, 150);
  }
  return ["corner", "stock-colour"].includes(type) ? "" : text.slice(0, 26);
};

const faultsIn = (line: Line): [at: string, fault: Fault][] => {
  const at = line.at ?? "";
  return [
    ...(line.found ?? []).map((fault): [string, Fault] => [at, fault]),
    ...(line.notes ?? []).flatMap((note) =>
      note.found.map((fault): [string, Fault] => [`${at} / ${note.at}`, fault])
    ),
    ...(line.errs ?? []).map((note): [string, Fault] => [
      at,
      { note, text: "", type: "error", what: "" },
    ]),
  ];
};

const count = (lines: Line[]) => {
  const dialogs = new Set(
    lines.flatMap(({ dialog }) =>
      dialog ? [dialog.replaceAll(/<[^>]+>|\d+/g, "")] : []
    )
  );
  const held = lines.reduce((n, line) => n + (line.blocked?.length ?? 0), 0);
  const pages = lines.filter((line) => line.page && line.at === "page").length;
  return `${pages} pages, ${dialogs.size} different dialogs, ${held} requests held back`;
};

export const report = (log: string, examples: number) => {
  const lines = readFileSync(log, "utf-8")
    .split("\n")
    .filter(Boolean)
    .map((line): Line => JSON.parse(line));
  const groups = new Map<string, string[]>();
  const add = (key: string, where: string) =>
    groups.set(key, [...(groups.get(key) ?? []), where]);
  for (const line of lines) {
    const page = line.job ?? "";
    for (const kind of TROUBLE) {
      if (line[kind]) {
        add(
          `${kind} ${plain(String(line[kind])).slice(0, 160)}`,
          `${page} ${line.at ?? ""}`
        );
      }
    }
    for (const [at, fault] of faultsIn(line)) {
      const what = plain(fault.what.replaceAll(STATES, ""));
      add(
        `${fault.type} ${what} «${textOf(fault)}»`,
        `${page} ${at}: ${fault.note.slice(0, 110)} ${line.shot ?? ""}`
      );
    }
  }
  console.log(count(lines));
  for (const [key, where] of [...groups].toSorted(
    (a, b) => b[1].length - a[1].length
  )) {
    console.log(
      [`${where.length}× ${key}`, ...where.slice(0, examples)].join("\n     ")
    );
  }
};
