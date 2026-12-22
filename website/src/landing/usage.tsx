"use client";
import { useState } from "react";

import { Chart } from "./chart";
import type { Line } from "./chart";
import { minuteLabel, series } from "./data";
import { Segmented } from "./segmented";

export const BLUE = "oklch(0.65 0.17 250)";
export const PURPLE = "oklch(0.6 0.2 290)";
export const TEAL = "oklch(0.75 0.13 180)";
const COLORS = [BLUE, PURPLE, TEAL];

export interface Wave {
  name: string;
  base: number;
  spread: number;
  bump?: [from: number, to: number, height: number];
}

/** A chart's lines, its axis step, and how its numbers read. */
export interface Plot {
  title: string;
  unit: string;
  step: number;
  steps: number;
  digits?: number;
  waves: Wave[];
}

const RANGES: Record<string, { seed: number; label: (i: number) => string }> = {
  "Last day": {
    label: (i) =>
      `${String(Math.floor((i / 60) * 24 + 12) % 24).padStart(2, "0")}:00`,
    seed: 7,
  },
  "Last hour": { label: minuteLabel, seed: 1 },
  "Last week": {
    label: (i) => `Dec ${15 + Math.floor((i / 60) * 7)}`,
    seed: 13,
  },
};

const linesOf = (plot: Plot, seed: number, lift: number): Line[] =>
  plot.waves.map((wave, i) => ({
    color: COLORS[i] ?? BLUE,
    format: (value) => `${value.toFixed(plot.digits ?? 1)}${plot.unit}`,
    name: wave.name,
    values: series(
      seed + i * 3 + plot.title.length,
      wave.base * lift,
      wave.spread,
      wave.bump
    ),
  }));

const ticksOf = ({ step, steps, unit }: Plot) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const value = Number((i * step).toFixed(4));
    return { label: `${value}${unit}`, value };
  });

/** A summary's charts, with the time range and the kind of value they show. */
export function Usage({
  plots,
  seed = 0,
  height = 146,
}: {
  plots: Plot[];
  seed?: number;
  height?: number;
}) {
  const [range, setRange] = useState("Last hour");
  const [mode, setMode] = useState("Average");
  const label = RANGES[range]?.label ?? minuteLabel;
  const start = seed + (RANGES[range]?.seed ?? 1);
  const peak = mode === "Maximum";
  return (
    <section className="flex flex-col gap-4">
      <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <h2 className="text-base leading-6 font-semibold">Usage</h2>
        <div className="flex items-center gap-2">
          <select
            aria-label="Time range"
            value={range}
            onChange={(event) => setRange(event.target.value)}
            className="lp-select"
          >
            {Object.keys(RANGES).map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
          <Segmented
            label="Values"
            options={["Maximum", "Average"]}
            value={mode}
            onChange={setMode}
            size="md"
          />
        </div>
      </div>
      <div className={`grid gap-5 ${plots.length > 1 ? "lg:grid-cols-2" : ""}`}>
        {plots.map((plot) => (
          <Chart
            key={plot.title}
            title={plot.title}
            lines={linesOf(plot, start + (peak ? 100 : 0), peak ? 1.12 : 1)}
            top={plot.step * plot.steps * 1.04}
            height={height}
            ticks={ticksOf(plot)}
            label={label}
          />
        ))}
      </div>
    </section>
  );
}
