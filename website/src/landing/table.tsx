"use client";
import { useState } from "react";
import type {
  CSSProperties,
  KeyboardEvent,
  MouseEvent,
  ReactNode,
} from "react";

import { Icon } from "./icon";
import { textOf } from "./pagedata";
import type { Cell, Column, Part, Row } from "./pagedata";
import { useToast } from "./toast";

/** Stops the second click of a double-click from selecting a word. */
export const keepSelection = (event: MouseEvent) => {
  if (event.detail > 1) {
    event.preventDefault();
  }
};

export const isButton = ({ target }: MouseEvent) =>
  target instanceof Element && target.closest("button") !== null;

/** The least a column may shrink to: room for its title and the start of its text. */
function leastOf(col: Column, i: number, rows: Row[]) {
  if (col.wrap) {
    return 320;
  }
  const letters = i === 0 ? 18 : 10;
  const texts = rows.map((row) => {
    const cell = Array.isArray(row) ? row[i] : undefined;
    const icon = typeof cell === "object" && cell.icon ? 3 : 0;
    return Math.min(letters, textOf(cell).length) + icon;
  });
  return col.w ?? Math.max(col.t.length, ...texts) * 7 + 24;
}

/** The grid's column widths, and the least it may shrink to before it scrolls sideways. */
function sizes(cols: Column[], rows: Row[]): CSSProperties {
  const least = cols.map((col, i) => leastOf(col, i, rows));
  const tracks = cols.map((col, i) =>
    col.f ? `minmax(${least[i]}px, ${col.f}fr)` : `${col.w}px`
  );
  return {
    gridTemplateColumns: tracks.join(" "),
    minWidth: least.reduce((sum, width) => sum + width, 0),
  };
}

const levelOf = (row: Row) => {
  const first = Array.isArray(row) ? row[0] : undefined;
  return (typeof first === "object" && first.level) || 1;
};

export function Switch({
  on,
  label,
  onToast,
}: {
  on: boolean;
  label: string;
  onToast?: () => void;
}) {
  const [checked, setChecked] = useState(on);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={(event) => {
        event.stopPropagation();
        setChecked(!checked);
        onToast?.();
      }}
      className="lp-switch"
    />
  );
}

function Meter({ value, label }: { value: number; label: string }) {
  return (
    <span
      role="meter"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`lp-meter thin ${value > 80 ? "high" : ""}`}
    >
      <i style={{ width: `${value}%` }} />
    </span>
  );
}

const ACTS: Record<string, string> = {
  addBox: "Add",
  pencil: "Edit",
  trash: "Remove",
};

function Inside({ cell, column }: { cell: Cell; column: string }) {
  const toast = useToast();
  if (typeof cell === "string") {
    return <>{cell}</>;
  }
  const text = cell.t ?? "";
  if (cell.on !== undefined) {
    return <Switch on={Boolean(cell.on)} label={column} />;
  }
  if (cell.acts) {
    return (
      <span className="flex gap-1">
        {cell.acts.map((name) => (
          <button
            key={name}
            type="button"
            aria-label={ACTS[name]}
            onClick={() => toast(`${ACTS[name]} is off in the demo.`)}
            className="text-(--subtle) hover:text-(--text)"
          >
            <Icon name={name} />
          </button>
        ))}
      </span>
    );
  }
  if (cell.badge) {
    return (
      <span className={`lp-badge ${cell.badge === "warning" ? "warning" : ""}`}>
        {text}
      </span>
    );
  }
  const lead: ReactNode[] = [
    cell.dot && <i key="dot" className={`lp-dot ${cell.dot}`} />,
    cell.meter !== undefined && (
      <Meter key="meter" value={cell.meter} label={column} />
    ),
    cell.icon && (
      <Icon
        key="icon"
        name={cell.icon}
        size={cell.icon === "caretRight" ? 12 : 16}
        className={cell.icon === "ok" ? "text-(--success)" : "opacity-40"}
      />
    ),
  ].filter(Boolean);
  if (!lead.length) {
    return <>{text}</>;
  }
  return (
    <span
      className={`flex min-w-0 items-center ${cell.meter === undefined ? "gap-2" : "gap-3"}`}
    >
      {lead}
      <span className="truncate">{text}</span>
    </span>
  );
}

const toneOf = (cell: Cell, first: boolean, bold: boolean) => {
  if (typeof cell === "string") {
    return first && bold ? "font-medium" : "";
  }
  if (cell.num) {
    return "text-(--subtle) tabular-nums";
  }
  if (cell.sub) {
    return "text-(--subtle)";
  }
  return (first && bold) || (cell.icon && cell.icon !== "ok")
    ? "font-medium"
    : "";
};

function CellView({
  cell,
  column,
  first,
  bold,
  tree,
  shut,
  onFold,
}: {
  cell: Cell;
  column: Column;
  first: boolean;
  bold: boolean;
  tree: boolean;
  shut: boolean;
  onFold: () => void;
}) {
  const inside = <Inside cell={cell} column={column.t} />;
  const text = textOf(cell);
  const lines = Boolean(column.wrap) || text.includes("\n");
  const branch = tree && typeof cell === "object" ? cell : undefined;
  return (
    <div
      role="gridcell"
      title={text.length > 24 ? text : undefined}
      className={`lp-cell ${toneOf(cell, first, bold)} ${column.a ? "text-right" : ""} ${lines ? "py-[9px] [overflow-wrap:anywhere] whitespace-pre-line!" : ""}`}
    >
      {branch ? (
        <span
          className="flex min-w-0 items-center"
          style={{ paddingLeft: ((branch.level ?? 1) - 1) * 24 }}
        >
          {branch.open && (
            <button
              type="button"
              aria-label={`${shut ? "Expand" : "Collapse"} ${text}`}
              aria-expanded={!shut}
              onClick={(event) => {
                event.stopPropagation();
                onFold();
              }}
              className="lp-fold"
            >
              <Icon name="caretRight" size={12} />
            </button>
          )}
          {inside}
        </span>
      ) : (
        inside
      )}
    </div>
  );
}

function Head({ cols, style }: { cols: Column[]; style: CSSProperties }) {
  return (
    <div role="row" className="lp-row head" style={style}>
      {cols.map((col, i) => (
        <div
          key={`${col.t}-${i}`}
          role="columnheader"
          className={`lp-cell ${col.a ? "text-right" : ""}`}
        >
          {col.t}
          {col.sort && (
            <Icon
              name="caretUp"
              size={12}
              className={`sort ${col.sort === "DESC" ? "rotate-180" : ""}`}
            />
          )}
        </div>
      ))}
    </div>
  );
}

/** Splits rows at their group titles. Each group is drawn as its own card with its own header. */
function groupsOf(rows: Row[]) {
  const groups: { title?: string; rows: [index: number, cells: Cell[]][] }[] =
    [];
  for (const [index, row] of rows.entries()) {
    if (!Array.isArray(row)) {
      groups.push({ rows: [], title: row.group });
      continue;
    }
    if (!groups.length) {
      groups.push({ rows: [] });
    }
    groups.at(-1)?.rows.push([index, row]);
  }
  return groups.filter((group) => group.rows.length);
}

/** Leaves out the rows under a closed branch. */
function openRows(rows: Row[], shut: Set<string>) {
  let under = Infinity;
  return rows.filter((row) => {
    const level = levelOf(row);
    if (level > under) {
      return false;
    }
    const first = Array.isArray(row) ? row[0] : undefined;
    under = shut.has(textOf(first)) ? level : Infinity;
    return true;
  });
}

function toggled(names: Set<string>, name: string) {
  const next = new Set(names);
  if (!next.delete(name)) {
    next.add(name);
  }
  return next;
}

/** A table (ui/_table.scss): the header stays put while the rows scroll. Click a row, or use the arrow keys, to choose it. Double-click it, or press Enter, to open it. */
export function Table({
  part,
  rows,
  chosen,
  onChoose,
  onOpen,
  width,
}: {
  part: Part;
  rows: Row[];
  chosen: number | null;
  onChoose: (index: number) => void;
  onOpen?: (index: number) => void;
  width?: number;
}) {
  const [shut, setShut] = useState<Set<string>>(() => new Set());
  const cols = part.cols ?? [];
  const style = sizes(cols, rows);
  const shown = openRows(rows, shut);
  const groups = groupsOf(shown);
  const tree = rows.some((row) => levelOf(row) > 1);
  const order = groups.flatMap((group) => group.rows.map(([index]) => index));

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Enter" && event.target === event.currentTarget) {
      event.preventDefault();
      if (chosen !== null) {
        onOpen?.(chosen);
      }
      return;
    }
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step || event.target !== event.currentTarget) {
      return;
    }
    event.preventDefault();
    const at = chosen === null ? -1 : order.indexOf(chosen);
    const next = order[Math.min(order.length - 1, Math.max(0, at + step))];
    if (next !== undefined) {
      onChoose(next);
    }
  };

  return (
    <div
      role="grid"
      aria-label={part.title}
      tabIndex={0}
      onKeyDown={onKeyDown}
      style={{ width, maxWidth: "100%" }}
      className={`lp-rows ${groups[0]?.title ? "grouped lp-fade" : ""}`}
    >
      {groups.map((group, n) => (
        <div
          key={group.title ?? n}
          role="rowgroup"
          className="group"
          style={{ minWidth: style.minWidth }}
        >
          {group.title && <p className="lp-group">{group.title}</p>}
          <div className="body">
            {!part.plain && <Head cols={cols} style={style} />}
            {group.rows.map(([index, cells]) => (
              <div
                key={index}
                role="row"
                aria-selected={index === chosen}
                onClick={() => onChoose(index)}
                onMouseDown={keepSelection}
                onDoubleClick={(event) => {
                  if (!isButton(event)) {
                    onOpen?.(index);
                  }
                }}
                className="lp-row"
                style={style}
              >
                {cols.map((column, i) => (
                  <CellView
                    key={`${column.t}-${i}`}
                    cell={cells[i] ?? ""}
                    column={column}
                    first={i === 0}
                    bold={Boolean(part.bold)}
                    tree={tree && i === 0}
                    shut={shut.has(textOf(cells[0]))}
                    onFold={() => setShut(toggled(shut, textOf(cells[0])))}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
