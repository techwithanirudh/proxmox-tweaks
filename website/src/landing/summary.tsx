"use client";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import { Chart } from "./chart";
import type { Line } from "./chart";
import {
  NODE_DETAILS,
  NODE_STATS,
  UPTIME,
  formatUptime,
  minuteLabel,
  series,
} from "./data";
import type { Stat } from "./data";
import { Segmented } from "./segmented";

export const BLUE = "oklch(0.65 0.17 250)";
export const PURPLE = "oklch(0.6 0.2 290)";
export const TEAL = "oklch(0.75 0.13 180)";

export function StatCard({ label, value, detail }: Stat) {
  return (
    <div className="lp-tile">
      <p>{label}</p>
      <p className="flex items-baseline gap-2 tabular-nums">
        <b className="text-base leading-6 font-semibold whitespace-nowrap">
          {value.toFixed(2)}%
        </b>
        <span className="truncate text-[13px] leading-[18.5714px] text-(--subtle)">
          {detail}
        </span>
      </p>
      <span
        role="meter"
        aria-label={label}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        className={`lp-meter mt-3 ${value > 80 ? "high" : ""}`}
      >
        <i style={{ width: `${value}%` }} />
      </span>
    </div>
  );
}

/** Label and value pairs in one grid, two or four columns wide (pages/_summary.scss .pt-facts). */
export function Details({
  rows,
  wide = false,
}: {
  rows: [string, ReactNode][];
  wide?: boolean;
}) {
  return (
    <dl
      className={`lp-facts ${wide ? "lg:grid-cols-[auto_minmax(0,1fr)_auto_224px]" : ""}`}
    >
      {rows.map(([key, value]) => (
        <div key={key} className="contents">
          <dt>{key}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function useUptime() {
  const [seconds, setSeconds] = useState(UPTIME);
  useEffect(() => {
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  return formatUptime(seconds);
}

function NodeDetails() {
  const uptime = useUptime();
  const [versions, setVersions] = useState(false);
  const right: [string, ReactNode][] = [
    ["Uptime", <span className="tabular-nums">{uptime}</span>],
    ["Load average", "0.69, 0.66, 0.68"],
    ["IO delay", "0.08%"],
    ["KSM sharing", "0"],
  ];
  const rows = NODE_DETAILS.flatMap((row, i) => {
    const other = right[i];
    return other ? [row, other] : [row];
  });
  return (
    <section className="lp-card">
      <header>
        <h3>Node details</h3>
        <div className="flex items-center gap-2">
          <span className="lp-badge warning max-lg:hidden">
            Non production-ready repository
          </span>
          <button
            type="button"
            aria-expanded={versions}
            onClick={() => setVersions(!versions)}
            className="lp-btn ghost sm flush"
          >
            Package versions
          </button>
        </div>
      </header>
      <div className="lp-inner px-5 py-4">
        <Details rows={rows} wide />
        {versions && (
          <pre className="mt-3 border-t border-(--hairline) pt-3 font-mono text-xs leading-5 whitespace-pre-wrap text-(--subtle)">
            {
              "proxmox-ve: 9.3.1 (running kernel: 7.0.14-35-pve)\npve-manager: 9.3.1 (running version: 9.3.1/4cbab754a7da645d)"
            }
          </pre>
        )}
      </div>
    </section>
  );
}

const RANGES: Record<string, { seed: number; label: (i: number) => string }> = {
  "Last day": {
    label: (i) =>
      `${String(Math.floor((i / 60) * 24 + 3) % 24).padStart(2, "0")}:00`,
    seed: 7,
  },
  "Last hour": { label: minuteLabel, seed: 1 },
  "Last week": {
    label: (i) => `Dec ${12 + Math.floor((i / 60) * 7)}`,
    seed: 13,
  },
};

function usage(range: string, peak: boolean) {
  const seed = (RANGES[range]?.seed ?? 1) + (peak ? 100 : 0);
  const lift = peak ? 1.25 : 1;
  const cpu = series(seed, 20.5 * lift, 3, [9, 14, 6]);
  const io = series(seed + 1, 0.05, 0.06);
  const load = series(seed + 2, 0.6 * lift, 0.25, [20, 24, 0.45]);
  const percent = (value: number) => `${value.toFixed(value < 1 ? 2 : 1)}%`;
  const cpuLines: Line[] = [
    { color: BLUE, format: percent, name: "CPU usage", values: cpu },
    { color: PURPLE, format: percent, name: "IO delay", values: io },
  ];
  const loadLines: Line[] = [
    {
      color: BLUE,
      format: (value) => value.toFixed(2),
      name: "Load average",
      values: load,
    },
  ];
  return { cpuLines, loadLines };
}

function Usage() {
  const [range, setRange] = useState("Last hour");
  const [mode, setMode] = useState("Average");
  const { cpuLines, loadLines } = usage(range, mode === "Maximum");
  const label = RANGES[range]?.label ?? minuteLabel;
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
      <div className="grid gap-5 lg:grid-cols-2">
        <Chart
          title="CPU usage"
          lines={cpuLines}
          top={31}
          height={146}
          ticks={[0, 5, 10, 15, 20, 25, 30].map((value) => ({
            label: `${value}%`,
            value,
          }))}
          label={label}
        />
        <Chart
          title="Server load"
          lines={loadLines}
          top={1.25}
          height={146}
          ticks={[0, 0.2, 0.4, 0.6, 0.8, 1, 1.2].map((value) => ({
            label: String(value),
            value,
          }))}
          label={label}
        />
      </div>
    </section>
  );
}

/** The node's Summary tab: three meters, its details and two charts. */
export function NodeSummary() {
  return (
    <div className="flex flex-col gap-5 p-4 text-sm sm:p-6">
      <div className="grid gap-5 sm:grid-cols-3">
        {NODE_STATS.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>
      <NodeDetails />
      <Usage />
    </div>
  );
}
