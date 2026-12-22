import type { Resource } from "../data";
import { asGuest, recordedAs } from "./made";
import type { Forms, Win } from "./types";

/** Looks up recorded windows by "<resource>#<page>#<table>#<row>". Windows that look the same are stored once. */
export function bookOf({ windows, create }: Forms) {
  const targetOf = (id: string) => {
    const found = windows[id];
    return typeof found === "string" ? found : id;
  };
  const find = (id: string): Win | undefined => {
    const found = windows[targetOf(id)];
    return typeof found === "string" ? undefined : found;
  };
  /** The first row of the same table that opens the same window. Memory and Swap share one, for example. */
  const keyOf = (id: string) => {
    if (!find(id)) {
      return;
    }
    const cut = id.lastIndexOf("#") + 1;
    const table = id.slice(0, cut);
    const last = Number(id.slice(cut));
    for (let row = 0; row < last; row += 1) {
      if (windows[table + row] && targetOf(table + row) === targetOf(id)) {
        return table + row;
      }
    }
    return id;
  };
  return {
    create,
    find,
    /** The window a row opens, by the name its changes are kept under. */
    windowOf(owner: string, row: string, resources: Resource[]) {
      const key = keyOf(`${recordedAs(owner, resources)}#${row}`);
      return key && owner + key.slice(key.indexOf("#"));
    },
    /** The window itself, for a recorded guest or one the visitor made. */
    open(id: string, resources: Resource[]) {
      const cut = id.indexOf("#");
      const owner = id.slice(0, cut);
      const item = resources.find((other) => other.id === owner);
      const win = find((item?.like ?? owner) + id.slice(cut));
      return win && item ? asGuest(win, item) : win;
    },
  };
}

export type Book = ReturnType<typeof bookOf>;
