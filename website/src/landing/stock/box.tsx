"use client";
import { useState } from "react";
import type { ReactNode } from "react";

import { StockChart } from "./chart";
import { Combo, Segments } from "./controls";
import { Fa } from "./icon";
import { RANGE_NAMES } from "./plots";
import type { StockPlot, View } from "./plots";

/** A titled box of a summary. */
export function BoxPanel({
  title,
  tools,
  height,
  children,
}: {
  title: ReactNode;
  tools?: ReactNode;
  height?: number;
  children: ReactNode;
}) {
  return (
    <section className="st-box-panel">
      <header>
        <h3>{title}</h3>
        {tools}
      </header>
      <div className="body" style={{ height }}>
        {children}
      </div>
    </section>
  );
}

/** A label and its value, with a bar under it when `part` is given. */
export function Info({
  label,
  icon,
  part,
  children,
}: {
  label: string;
  icon?: string;
  part?: number;
  children: ReactNode;
}) {
  return (
    <div className={`st-info ${part === undefined ? "" : "meter"}`}>
      <span className="name">
        {icon && <Fa name={icon} />}
        {label}
      </span>
      <span>{children}</span>
      {part !== undefined && (
        <i>
          <b style={{ width: `${part}%` }} />
        </i>
      )}
    </div>
  );
}

/** A summary with charts under it, and the time range they show over it. */
export function Charted({
  tools,
  charts,
  children,
}: {
  tools?: ReactNode;
  charts: (view: View) => StockPlot[];
  children: ReactNode;
}) {
  const [range, setRange] = useState("Hour");
  const [mode, setMode] = useState("Average");
  return (
    <div className="st-summary">
      <div className="st-bar">
        {tools}
        <span className="flex-1" />
        <Combo
          label="Time range"
          value={range}
          options={RANGE_NAMES}
          width={170}
          onChange={setRange}
        />
        <Segments
          options={["Maximum", "Average"]}
          value={mode}
          onChange={setMode}
          look="inline"
        />
      </div>
      <div className="scroll">
        {children}
        {charts({ peak: mode === "Maximum", range }).map((plot) => (
          <StockChart key={plot.title} plot={plot} range={range} />
        ))}
      </div>
    </div>
  );
}
