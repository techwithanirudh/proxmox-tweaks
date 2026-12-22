"use client";
import { useState } from "react";
import type { CSSProperties, KeyboardEvent } from "react";

import { TAG_COLORS } from "../data";
import { isButton, keepSelection } from "../table";
import { useToast } from "../toast";
import { levelOf, textOf } from "./data";
import type { Cell, Column, RichCell, Row } from "./data";
import { Head } from "./head";
import type { Sort } from "./head";
import { Fa } from "./icon";

/** White or black text, whichever reads better on the color. Proxmox picks it by contrast too. */
const inkOn = (color: string) => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) =>
    Number.parseInt(color.slice(at, at + 2), 16)
  );
  return r * 0.3 + g * 0.59 + b * 0.11 > 140 ? "#000" : "#fff";
};

export function Tags({
  tags,
  dots = false,
}: {
  tags: string[];
  dots?: boolean;
}) {
  return (
    <span className={`st-tags ${dots ? "dots" : ""}`}>
      {tags.map((tag) => {
        const background = TAG_COLORS[tag] ?? "#888888";
        return (
          <span key={tag} style={{ background, color: inkOn(background) }}>
            <span className={dots ? "sr-only" : ""}>{tag}</span>
          </span>
        );
      })}
    </span>
  );
}

const OVERLAYS: Record<string, [icon: string, color: string]> = {
  cube: ["play", "good"],
  desktop: ["play", "good"],
  building: ["check-circle", "good"],
};

/** A guest's or node's icon, with the small mark that says it runs. */
export function TypeIcon({ cell }: { cell: RichCell }) {
  const { i = "", c } = cell;
  const overlay = c === "dim" ? undefined : OVERLAYS[i];
  return (
    <span className={`st-type ${c ?? ""}`}>
      <Fa name={i} />
      {overlay && <Fa name={overlay[0]} className={`mark ${overlay[1]}`} />}
      {cell.t?.startsWith("labthin") && (
        <Fa name="question-circle" className="mark" />
      )}
    </span>
  );
}

function CellInside({ cell, tall }: { cell: Cell; tall: boolean }) {
  const toast = useToast();
  if (typeof cell === "string") {
    return <>{cell}</>;
  }
  const { t, i, c = "", on, tags, acts } = cell;
  if (acts) {
    return (
      <span className="st-acts">
        {acts.map((name) => (
          <button
            key={name}
            type="button"
            aria-label={name === "pencil" ? "Edit" : "Remove"}
            onClick={(event) => {
              event.stopPropagation();
              toast("Mappings can't be changed in the demo.");
            }}
          >
            <Fa name={name} />
          </button>
        ))}
      </span>
    );
  }
  if (on !== undefined) {
    return (
      <i
        role="img"
        aria-label={on ? "On" : "Off"}
        className="st-box"
        data-on={on === 1}
      />
    );
  }
  const small = (
    <Fa name={i ?? ""} className={`${c} ${t === "NOW" ? "now" : ""}`} />
  );
  const icon = tall && c !== "good" ? <TypeIcon cell={cell} /> : small;
  return (
    <>
      {i && cell.w !== 2 && icon}
      {t}
      {i && cell.w === 2 && icon}
      {tags && <Tags tags={tags} />}
    </>
  );
}

function Branch({
  cell,
  lines,
  shut,
  onFold,
}: {
  cell: RichCell;
  /** For each level above: whether its line runs on below this row. */
  lines: boolean[];
  shut: boolean;
  onFold: () => void;
}) {
  return (
    <>
      {lines.slice(0, -1).map((on, i) => (
        <i key={i} className={`elbow ${on ? "through" : ""}`} />
      ))}
      <i className={`elbow end ${lines.at(-1) ? "through" : ""}`}>
        {cell.x && (
          <button
            type="button"
            aria-label={`${shut ? "Expand" : "Collapse"} ${cell.t}`}
            aria-expanded={!shut}
            onClick={(event) => {
              event.stopPropagation();
              onFold();
            }}
            data-shut={shut}
          />
        )}
      </i>
    </>
  );
}

const sizeOf = (cols: Column[], wide: number): CSSProperties => {
  const real = cols.reduce((sum, col) => sum + col.w, 0);
  const over = real > wide + 2;
  const least = (col: Column) => (col.f && !over ? 40 : col.w);
  // the captured widths of the columns that share the free room are also their shares
  return {
    gridTemplateColumns: cols
      .map((col) =>
        col.f ? `minmax(${least(col)}px, ${col.w}fr)` : `${col.w}px`
      )
      .join(" "),
    minWidth: cols.reduce((sum, col) => sum + least(col), 0),
  };
};

/** Leaves out the rows under a closed branch or group, and says which lines run past each row. */
function openRows(rows: Row[], shut: Set<string>) {
  let under = Infinity;
  let group = false;
  const open: { row: Row; index: number; lines: boolean[] }[] = [];
  for (const [index, row] of rows.entries()) {
    if (!Array.isArray(row)) {
      group = shut.has(row.group);
      open.push({ index, lines: [], row });
      continue;
    }
    const level = levelOf(row);
    if (group || level > under) {
      continue;
    }
    under = level && shut.has(textOf(row[0])) ? level : Infinity;
    const lines = Array.from({ length: level }, (_, i) => {
      const next = rows
        .slice(index + 1)
        .find((other) => levelOf(other) <= i + 1);
      return next !== undefined && levelOf(next) === i + 1;
    });
    open.push({ index, lines, row });
  }
  return open;
}

const compare = new Intl.Collator("en", { numeric: true }).compare;

function sorted(rows: Row[], sort: Sort | null) {
  const flat = rows.every((row) => Array.isArray(row) && !levelOf(row));
  if (!sort || !flat) {
    return rows;
  }
  const [column, down] = sort;
  const at = (row: Row) => (Array.isArray(row) ? textOf(row[column]) : "");
  return rows.toSorted((a, b) => compare(at(a), at(b)) * (down ? -1 : 1));
}

const look = (cell: Cell, col: Column) => {
  const text = textOf(cell);
  if (typeof cell === "object" && cell.w === 2) {
    return "warning";
  }
  if (col.wrap) {
    return "wrap";
  }
  if (text.includes("\n")) {
    return "lines";
  }
  return text ? "" : "icon";
};

function Line({
  cells,
  lines,
  cols,
  tall,
  style,
  chosen,
  shut,
  onFold,
  onChoose,
  onOpen,
}: {
  cells: Cell[];
  lines: boolean[];
  cols: Column[];
  tall: boolean;
  style: CSSProperties;
  chosen: boolean;
  shut: Set<string>;
  onFold: (name: string) => void;
  onChoose: () => void;
  onOpen: () => void;
}) {
  const warning = cells.some(
    (cell) => typeof cell === "object" && cell.w === 1
  );
  const failed = cells.some((cell) => textOf(cell).startsWith("Error: "));
  return (
    <div
      role="row"
      aria-selected={chosen}
      onClick={onChoose}
      onMouseDown={keepSelection}
      onDoubleClick={(event) => {
        if (!isButton(event)) {
          onOpen();
        }
      }}
      style={style}
      className={`st-row ${warning ? "warning" : ""} ${failed ? "failed" : ""}`}
    >
      {cols.map((col, i) => {
        const cell = cells[i] ?? "";
        const text = textOf(cell);
        return (
          <div
            key={`${col.t}-${i}`}
            role="gridcell"
            className={`st-cell ${col.a ?? ""} ${look(cell, col)}`}
          >
            {typeof cell === "object" && cell.lv && (
              <Branch
                cell={cell}
                lines={lines}
                shut={shut.has(text)}
                onFold={() => onFold(text)}
              />
            )}
            <CellInside cell={cell} tall={tall} />
          </div>
        );
      })}
    </div>
  );
}

/** A Proxmox table or tree table. Click a heading to sort, and a row (or use the arrow keys) to choose it. */
export function Grid({
  label,
  cols,
  rows,
  wide,
  bare = false,
  tall = false,
  look: extra = "",
  empty,
  chosen,
  onChoose,
  onOpen,
}: {
  label: string;
  cols: Column[];
  rows: Row[];
  /** The width it was captured at, which decides whether it scrolls sideways. */
  wide: number;
  bare?: boolean;
  tall?: boolean;
  /** More class names for how its rows look. */
  look?: string;
  empty?: string;
  chosen: Row | null;
  onChoose: (row: Row) => void;
  onOpen?: (row: Row) => void;
}) {
  const [sort, setSort] = useState<Sort | null>(null);
  const [shut, setShut] = useState<Set<string>>(() => new Set());
  const style = sizeOf(cols, wide);
  const tree = rows.some((row) => levelOf(row) > 0);
  const open = openRows(sorted(rows, sort), shut);
  const fold = (name: string) => {
    const next = new Set(shut);
    if (!next.delete(name)) {
      next.add(name);
    }
    setShut(next);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1, Enter: 0 }[event.key];
    if (step === undefined || event.target !== event.currentTarget) {
      return;
    }
    event.preventDefault();
    if (!step) {
      if (chosen) {
        onOpen?.(chosen);
      }
      return;
    }
    const all = open.map((line) => line.row).filter(Array.isArray);
    const at = chosen ? all.indexOf(chosen as Cell[]) : -1;
    const next = all[Math.min(all.length - 1, Math.max(0, at + step))];
    if (next) {
      onChoose(next);
    }
  };
  return (
    <div
      role="grid"
      aria-label={label}
      tabIndex={0}
      onKeyDown={onKeyDown}
      className={`st-grid ${tree ? "tree" : ""} ${tall ? "tall" : ""} ${extra}`}
    >
      {!bare && <Head cols={cols} sort={sort} onSort={setSort} style={style} />}
      {!open.length && empty && <p className="empty">{empty}</p>}
      {open.map(({ row, index, lines }) =>
        Array.isArray(row) ? (
          <Line
            key={index}
            cells={row}
            lines={lines}
            cols={cols}
            tall={tall}
            style={style}
            chosen={row === chosen}
            shut={shut}
            onFold={fold}
            onChoose={() => onChoose(row)}
            onOpen={() => onOpen?.(row)}
          />
        ) : (
          <button
            key={index}
            type="button"
            aria-expanded={!shut.has(row.group)}
            onClick={() => fold(row.group)}
            className="st-group"
            style={{ minWidth: style.minWidth }}
          >
            <i data-shut={shut.has(row.group)} />
            {row.group}
          </button>
        )
      )}
    </div>
  );
}
