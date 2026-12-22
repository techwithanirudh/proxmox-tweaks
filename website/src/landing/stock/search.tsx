"use client";
import { useRef, useState } from "react";

import { TREE_ORDER } from "../data";
import { useOutside } from "../menu";
import { useDemo } from "../state";
import type { Cell, Column } from "./data";
import { Grid } from "./grid";
import { fullName, iconOf } from "./tree";

const TYPES = { sdn: "zone" } as Partial<Record<string, string>>;
const POOLED = new Set(["100", "101"]);

const COLUMNS: Column[] = [
  { t: "Type", w: 100 },
  { f: 1, t: "Description", w: 298 },
  { t: "Node", w: 100 },
  { t: "Pool", w: 100 },
];

/** The search field of the top bar. Its results open under it. */
export function Search() {
  const { resources, select } = useDemo();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useOutside(root, open, () => setOpen(false));
  const words = query.toLowerCase().trim();
  const found = [...TREE_ORDER, "pt-test", "prod"].flatMap((id) => {
    const item = resources.find((other) => other.id === id);
    const text =
      item && `${item.kind} ${fullName(item)} ${item.tags?.join(" ") ?? ""}`;
    return item && text?.toLowerCase().includes(words) ? [item] : [];
  });
  const rows: Cell[][] = found.map((item) => [
    { ...iconOf(item), t: TYPES[item.kind] ?? item.kind },
    { t: fullName(item), ...(item.tags && { tags: item.tags }) },
    item.kind === "pool" ? "" : "pt-test",
    POOLED.has(item.id) ? "prod" : "",
  ]);
  const go = (at: number) => {
    const item = found[at];
    if (item) {
      select(item.id);
      setOpen(false);
      setQuery("");
    }
  };
  return (
    <div ref={root} className="st-search">
      <span className="st-field">
        <input
          type="text"
          aria-label="Search"
          placeholder="Search"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setOpen(true);
            setQuery(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              go(0);
            } else if (event.key === "Escape") {
              setOpen(false);
            }
          }}
        />
      </span>
      {open && (
        <div className="results">
          <Grid
            label="Results"
            cols={COLUMNS}
            rows={rows}
            wide={598}
            tall
            chosen={rows[0] ?? null}
            onChoose={(row) => go(rows.indexOf(row as Cell[]))}
          />
        </div>
      )}
    </div>
  );
}
