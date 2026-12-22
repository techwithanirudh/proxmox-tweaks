"use client";
import type { CSSProperties } from "react";

import type { Column } from "./data";
import { Fa } from "./icon";

export type Sort = [column: number, down: boolean];

function SortArrow({ down }: { down: boolean }) {
  return (
    <svg
      viewBox="0 0 12 14"
      width="12"
      height="14"
      aria-hidden="true"
      className={`sort ${down ? "rotate-180" : ""}`}
    >
      <path d="M6 1v12M1.5 5.5 6 1l4.5 4.5" fill="none" stroke="currentColor" />
    </svg>
  );
}

/** The headings that sit over several columns, each with the columns it spans. */
const groupsOf = (cols: Column[]) =>
  [...new Set(cols.flatMap((col) => col.g ?? []))].map((name) => {
    const from = cols.findIndex((col) => col.g === name);
    return { from, name, span: cols.filter((col) => col.g === name).length };
  });

/** A table's headings. Clicking one sorts by it. */
export function Head({
  cols,
  sort,
  onSort,
  style,
}: {
  cols: Column[];
  sort: Sort | null;
  onSort: (sort: Sort) => void;
  style: CSSProperties;
}) {
  const groups = groupsOf(cols);
  const place = (col: Column, i: number): CSSProperties | undefined =>
    groups.length
      ? { gridColumn: i + 1, gridRow: col.g ? "2" : "1 / 3" }
      : undefined;
  return (
    <div role="row" className="st-row head" style={style}>
      {groups.map(({ name, from, span }) => (
        <div
          key={name}
          role="presentation"
          className="st-cell over"
          style={{ gridColumn: `${from + 1} / span ${span}`, gridRow: 1 }}
        >
          {name}
        </div>
      ))}
      {cols.map((col, i) => {
        const on = sort ? sort[0] === i : Boolean(col.s);
        const down = sort ? sort[1] : col.s === "desc";
        return (
          <div
            key={`${col.t}-${i}`}
            role="columnheader"
            data-on={on}
            className={`st-cell ${col.a ?? ""}`}
            style={place(col, i)}
          >
            <button type="button" onClick={() => onSort([i, on && !down])}>
              <span className="truncate">{col.t}</span>
              {col.i && <Fa name={col.i} />}
              {on && <SortArrow down={down} />}
            </button>
          </div>
        );
      })}
    </div>
  );
}
