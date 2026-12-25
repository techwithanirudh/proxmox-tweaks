import type { Resource } from "../data";

/** What the recorded guests are called. */
const NAMES: Record<string, string> = { "102": "made-here", "200": "builder" };

/** Turns something recorded from one guest into the same thing for a guest the visitor made. */
export function asGuest<T>(recorded: T, { id, name, like, made }: Resource): T {
  if (!like || !made || !recorded) {
    return recorded;
  }
  const text = JSON.stringify(recorded)
    .replaceAll(new RegExp(`\\b${like}\\b`, "g"), id)
    .replaceAll(NAMES[like] ?? "", name)
    .replaceAll(/4A:12:C(?=\d)/g, `4A:12:D${id.at(-2)}`)
    .replaceAll(/size=(204M|1G)\b/g, `size=${made.disk}G`)
    .replaceAll(/192\.168\.1\.105\/24 [^"]*/g, made.address ?? "");
  return JSON.parse(text) as T;
}

/** The recorded guest a resource is modeled on, or the resource itself. */
export const recordedAs = (id: string, resources: Resource[]) =>
  resources.find((item) => item.id === id)?.like ?? id;

/** The new guests a page of resources should also list. */
export function madeOn(page: string, id: string, resources: Resource[]) {
  if (page !== "search" && page !== "members") {
    return [];
  }
  return resources.filter(
    ({ made }) => made && (page === "search" || made.pool === id)
  );
}

/** Puts a row for each new guest after the last row of its kind. */
export function withMade<R>(
  rows: R[],
  made: Resource[],
  kindOf: (row: R) => string | undefined,
  rowOf: (item: Resource) => R
) {
  let list = rows;
  for (const item of made) {
    const at = list.findLastIndex((row) => kindOf(row) === item.kind);
    list = list.toSpliced(at === -1 ? list.length : at + 1, 0, rowOf(item));
  }
  return list;
}
