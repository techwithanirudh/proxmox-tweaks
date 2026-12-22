"use client";
import { useDemo } from "../state";
import type { Book } from "./book";
import { withEdit } from "./changes";
import type { Shape } from "./changes";
import { openedBy } from "./open";

/** A row of a page, and the window a double-click on it opens. */
export interface Line<R> {
  row: R;
  id?: string;
}

/** Ties the rows of a page to their windows. */
export function useRows(owner: string, page: string, book: Book) {
  const { edits, resources, select, show } = useDemo();
  return {
    /** The rows of one table, as they read after what the visitor saved. */
    linesOf<C, G>(
      rows: (C[] | G)[],
      table: number,
      titles: string[],
      shape: Shape<C>
    ) {
      let at = -1;
      return rows.map((row): Line<C[] | G> => {
        if (!Array.isArray(row)) {
          return { row };
        }
        at += 1;
        const id = book.windowOf(owner, `${page}#${table}#${at}`, resources);
        const edit = id ? edits[id] : undefined;
        return { id, row: edit ? withEdit(row, titles, edit, shape) : row };
      });
    },
    /** Does what a double-click on a row does in Proxmox. False when that is nothing. */
    open(titles: string[], texts: string[], id?: string) {
      const found = openedBy({ id, page, texts, titles }, resources);
      if (typeof found === "string") {
        select(found);
      } else if (found) {
        show(found);
      }
      return found !== null;
    },
  };
}
