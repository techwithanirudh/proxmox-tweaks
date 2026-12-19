// Compares what two builds look like, and groups the differences so one cause is one line.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

type Element = [
  depth: number,
  tag: string,
  classes: string,
  text: string,
  rect: string,
  attributes: string,
  style: number,
  before: number,
  after: number,
];
interface Snapshot {
  errors: string[];
  missed: string[];
  styles: string[];
  views: Record<string, Element[]>;
}
type Note = (what: string, where: string) => void;
const readSnapshot = (path: string): Snapshot =>
  JSON.parse(readFileSync(path, "utf-8"));

const parseStyle = (text = "") =>
  new Map(
    text.split("; ").map((part) => {
      const colon = part.indexOf(":");
      return [part.slice(0, colon), part.slice(colon + 2)];
    })
  );
const styleChanges = (before?: string, after?: string) => {
  const [a, b] = [parseStyle(before), parseStyle(after)];
  return [...new Set([...a.keys(), ...b.keys()])]
    .filter((key) => a.get(key) !== b.get(key))
    .map(
      (key) => `${key}: ${a.get(key) ?? "default"} → ${b.get(key) ?? "default"}`
    );
};

const hasMoved = (from: string, to: string) => {
  const sides = to.split(" ");
  return from
    .split(" ")
    .some((side, i) => Math.abs(Number(side) - Number(sides[i])) > 0.2);
};

const compareElement = (
  [old, oldStyles]: [Element, string[]],
  [now, nowStyles]: [Element, string[]],
  name: string,
  view: string,
  note: Note
) => {
  const [, , , oldText, oldPlace, oldAttributes, ...oldLooks] = old;
  const [, , , text, place, attributes, ...looks] = now;
  if (oldText !== text) {
    note(`text ${name}: "${oldText}" → "${text}"`, view);
  }
  if (hasMoved(oldPlace, place)) {
    note(`place ${name}`, `${view}: ${oldPlace} → ${place}`);
  }
  if (oldAttributes !== attributes) {
    note(`attributes ${name}: ${oldAttributes} → ${attributes}`, view);
  }
  for (const [i, part] of ["", "::before", "::after"].entries()) {
    const changes = styleChanges(
      oldStyles[oldLooks[i] ?? -1],
      nowStyles[looks[i] ?? -1]
    );
    for (const change of changes) {
      note(`style ${name}${part} ${change}`, view);
    }
  }
};

const compareView = (
  a: Snapshot,
  b: Snapshot,
  view: string,
  ignored: RegExp,
  note: Note
) => {
  const [before, after] = [a.views[view], b.views[view]];
  if (!before || !after) {
    note(`view only in the ${before ? "first" : "second"}`, view);
    return 0;
  }
  const nameOf = (element?: Element) => {
    if (!element) {
      return "nothing";
    }
    const classes = element[2].split(".").filter((name) => !ignored.test(name));
    return [element[1], ...classes].join(".");
  };
  const isSame = (old: Element, i: number) =>
    old[0] === after[i]?.[0] && nameOf(old) === nameOf(after[i]);
  const odd = before.findIndex((old, i) => !isSame(old, i));
  if (odd !== -1 || before.length !== after.length) {
    const at = odd === -1 ? before.length : odd;
    note(
      `structure: ${nameOf(before[at])} → ${nameOf(after[at])}`,
      `${view} #${at}`
    );
    return after.length;
  }
  for (const [i, now] of after.entries()) {
    compareElement(
      [before[i] as Element, a.styles],
      [now, b.styles],
      nameOf(now),
      view,
      note
    );
  }
  return after.length;
};

// Returns whether the two look the same.
export const diff = (
  folderA: string,
  folderB: string,
  only: RegExp,
  ignored: RegExp
) => {
  const found = new Map<string, string[]>();
  const note: Note = (what, where) =>
    found.set(what, [...(found.get(what) ?? []), where]);
  const measured = new Set(readdirSync(folderA));
  const files = readdirSync(folderB).filter(
    (file) => file.endsWith(".json") && measured.has(file) && only.test(file)
  );
  let views = 0;
  let elements = 0;
  for (const file of files) {
    const a = readSnapshot(join(folderA, file));
    const b = readSnapshot(join(folderB, file));
    for (const error of b.errors.filter((e) => !a.errors.includes(e))) {
      note(`NEW ERROR ${error.slice(0, 300)}`, file);
    }
    const names = new Set([...Object.keys(a.views), ...Object.keys(b.views)]);
    for (const view of names) {
      elements += compareView(a, b, view, ignored, note);
    }
    views += names.size;
  }
  // A moved element usually has its cause in one of the other differences.
  const moved = (what: string) => Number(what.startsWith("place"));
  const groups = [...found].toSorted(
    (a, b) => moved(a[0]) - moved(b[0]) || b[1].length - a[1].length
  );
  for (const [what, where] of groups) {
    const examples = [...new Set(where)].slice(0, 2);
    console.log([`${where.length}× ${what}`, ...examples].join("\n     "));
  }
  console.log(
    `\n${files.length} files, ${views} views, ${elements} elements compared, ${found.size} kinds of difference`
  );
  return found.size === 0;
};
