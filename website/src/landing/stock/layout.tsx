"use client";
import { useState } from "react";
import type { CSSProperties } from "react";

import { useDemo } from "../state";
import { Bar } from "./bar";
import { layoutOf, liveRow, textOf } from "./data";
import type { Layout, Panel, Row } from "./data";
import { Grid } from "./grid";
import { Fa } from "./icon";
import { Tool } from "./tool";

const wideOf = (layout: Layout): number => {
  if ("row" in layout) {
    return layout.row.reduce((sum, child) => sum + wideOf(child), 0);
  }
  return "col" in layout ? Math.max(...layout.col.map(wideOf)) : layout.wide;
};

/** A fixed height, or a share of the room that is left. */
const boxOf = (layout: Layout, across: boolean): CSSProperties => {
  if (across) {
    return { flex: `${wideOf(layout)} 1 0` };
  }
  return layout.h ? { flex: "none", height: layout.h } : { flex: "1 1 0" };
};

function filtered(rows: Row[], query: string, state: string) {
  const wanted = query.trim().toLowerCase();
  return rows.filter(
    (row) =>
      !Array.isArray(row) ||
      ((!wanted ||
        row.some((cell) => textOf(cell).toLowerCase().includes(wanted))) &&
        (!state || row.some((cell) => textOf(cell) === state)))
  );
}

interface Picking {
  /** Set once a row is chosen in the first panel of a page. */
  picked: boolean;
  onPicked: () => void;
}

function Body({ panel }: { panel: Panel }) {
  const { text, note, badge, dim, edit } = panel;
  if (badge) {
    const [icon, color, word] = badge;
    return (
      <div className="st-badge">
        <Fa name={icon} className={color} />
        {word}
      </div>
    );
  }
  if (edit) {
    return (
      <textarea
        aria-label="Hosts file"
        spellCheck={false}
        defaultValue={text}
        className="st-editor"
      />
    );
  }
  return (
    <>
      {note !== undefined && <h2 className="st-note">{note}</h2>}
      {text && <p className={dim ? "st-hint" : "st-text"}>{text}</p>}
    </>
  );
}

/** The names of the looks a panel's table has. */
const looksOf = (panel: Panel) =>
  (["plain", "rules", "flat", "icons", "soft", "drag"] as const)
    .filter((name) => panel[name])
    .join(" ");

function Title({
  panel: { title, fold },
  shut,
  onFold,
}: {
  panel: Panel;
  shut: boolean;
  onFold: () => void;
}) {
  if (!title) {
    return null;
  }
  const other = fold === "up" ? "down" : "up";
  return (
    <h3 className="st-title">
      {title}
      {fold && (
        <Tool
          kind={shut ? other : fold}
          label={`${shut ? "Expand" : "Collapse"} ${title}`}
          onPress={onFold}
        />
      )}
    </h3>
  );
}

function PanelView({
  panel,
  style,
  picked,
  onPicked,
}: { panel: Panel; style: CSSProperties } & Picking) {
  const { resources } = useDemo();
  const [query, setQuery] = useState("");
  const [segment, setSegment] = useState("");
  const [chosen, setChosen] = useState<Row | null>(null);
  const [shut, setShut] = useState(false);
  const { title, bar, cols, pick, mask } = panel;
  const source = (picked && pick) || panel.rows || [];
  const states = bar?.flatMap((tool) =>
    typeof tool === "object" && "seg" in tool ? tool.seg : []
  );
  const state = segment === states?.[0] ? "" : segment;
  const shown = filtered(
    source.map((row) => liveRow(row, resources)),
    query,
    state
  );
  // liveRow makes new rows for guests, so a chosen one is found again by its name
  const same = (row: Row) =>
    row === chosen ||
    (Array.isArray(row) &&
      Array.isArray(chosen) &&
      JSON.stringify(row.slice(0, 2)) === JSON.stringify(chosen.slice(0, 2)));
  return (
    <section
      className={`st-panel ${panel.frame ? "framed" : ""}`}
      style={shut ? { flex: "none", height: 37 } : style}
    >
      <Title panel={panel} shut={shut} onFold={() => setShut(!shut)} />
      {bar && (
        <Bar
          tools={bar}
          state={{
            onQuery: setQuery,
            onSegment: setSegment,
            query,
            ready: chosen !== null || (picked && Boolean(pick ?? mask)),
            segment,
          }}
        />
      )}
      <Body panel={panel} />
      {cols && (
        <Grid
          label={title ?? "Rows"}
          cols={cols}
          rows={shown}
          wide={panel.wide}
          bare={panel.bare === 1}
          tall={panel.tall === 1}
          look={looksOf(panel)}
          empty={panel.empty}
          chosen={shown.find(same) ?? null}
          onChoose={(row) => {
            setChosen(row);
            onPicked();
          }}
        />
      )}
      {mask && !picked && <div className="st-mask" />}
      {panel.over && (
        <div className={`st-mask why ${panel.bare ? "under" : ""}`}>
          <p>{panel.over}</p>
        </div>
      )}
    </section>
  );
}

function LayoutView({
  layout,
  style,
  first = true,
  ...picking
}: { layout: Layout; style: CSSProperties; first?: boolean } & Picking) {
  if (!("row" in layout || "col" in layout)) {
    return (
      <PanelView
        panel={layout}
        style={style}
        picked={!first && picking.picked}
        onPicked={first ? picking.onPicked : () => {}}
      />
    );
  }
  const across = "row" in layout;
  const children = across ? layout.row : layout.col;
  const { gap = 0 } = layout;
  return (
    <div
      className={`st-split ${across ? "across" : ""} ${gap === 5 && across ? "grey" : ""}`}
      style={{ ...style, gap }}
    >
      {children.map((child, i) => (
        <LayoutView
          key={i}
          layout={child}
          first={first && (i === 0 || !across)}
          style={boxOf(child, across)}
          {...picking}
        />
      ))}
    </div>
  );
}

/** Any page made of toolbars and tables, laid out as Proxmox does. */
export function PageView({ id, page }: { id: string; page: string }) {
  const [picked, setPicked] = useState(false);
  const layout = layoutOf(id, page);
  return (
    layout && (
      <LayoutView
        layout={layout}
        style={{ flex: "1 1 0" }}
        picked={picked}
        onPicked={() => setPicked(true)}
      />
    )
  );
}
