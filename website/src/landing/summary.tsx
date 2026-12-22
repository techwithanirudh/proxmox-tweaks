"use client";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import { NODE_DETAILS, NODE_STATS, UPTIME, formatUptime } from "./data";
import type { Stat } from "./data";
import { Usage } from "./usage";
import type { Plot } from "./usage";

/** A number with its label (pages/_summary.scss .pt-tile), and a meter when it is a share of something. */
export function Tile({
  label,
  value,
  detail,
  share,
}: {
  label: string;
  value: string;
  detail: string;
  share?: number;
}) {
  return (
    <div className={`lp-tile ${share === undefined ? "plain" : ""}`}>
      <p>{label}</p>
      <p className="flex items-baseline gap-2 tabular-nums">
        <b className="text-base leading-6 font-semibold whitespace-nowrap">
          {value}
        </b>
        <span className="truncate text-[13px] leading-[18.5714px] text-(--subtle)">
          {detail}
        </span>
      </p>
      {share !== undefined && (
        <span
          role="meter"
          aria-label={label}
          aria-valuenow={share}
          aria-valuemin={0}
          aria-valuemax={100}
          className={`lp-meter mt-3 ${share > 80 ? "high" : ""}`}
        >
          <i style={{ width: `${share}%` }} />
        </span>
      )}
    </div>
  );
}

export function StatCard({ label, value, detail }: Stat) {
  return (
    <Tile
      label={label}
      value={`${value.toFixed(2)}%`}
      detail={detail}
      share={value}
    />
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

/** A card with a title above it and, at its right, something to press. */
export function Card({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="lp-card">
      <header>
        <h3>{title}</h3>
        {action && <div className="flex items-center gap-2">{action}</div>}
      </header>
      <div className="lp-inner px-5 py-4">{children}</div>
    </section>
  );
}

/** Counts up from `from`, a second at a time. */
export function Uptime({ from = UPTIME }: { from?: number }) {
  const [seconds, setSeconds] = useState(from);
  useEffect(() => {
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  return <span className="tabular-nums">{formatUptime(seconds)}</span>;
}

const VERSIONS =
  "proxmox-ve: 9.3.1 (running kernel: 7.0.14-35-pve)\npve-manager: 9.3.1 (running version: 9.3.1/4cbab754a7da645d)";

function NodeDetails() {
  const [versions, setVersions] = useState(false);
  const right: [string, ReactNode][] = [
    ["Uptime", <Uptime key="uptime" />],
    ["Load average", "0.70, 0.49, 0.41"],
    ["IO delay", "0.07%"],
    ["KSM sharing", "0"],
  ];
  const rows = NODE_DETAILS.flatMap((row, i) => {
    const other = right[i];
    return other ? [row, other] : [row];
  });
  return (
    <Card
      title="Node details"
      action={
        <>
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
        </>
      }
    >
      <Details rows={rows} wide />
      {versions && (
        <pre className="mt-3 border-t border-(--hairline) pt-3 font-mono text-xs leading-5 whitespace-pre-wrap text-(--subtle)">
          {VERSIONS}
        </pre>
      )}
    </Card>
  );
}

export const NODE_PLOTS: Plot[] = [
  {
    step: 5,
    steps: 5,
    title: "CPU usage",
    unit: "%",
    waves: [
      { base: 13, bump: [9, 14, 6], name: "CPU usage", spread: 3 },
      { base: 0.07, name: "IO delay", spread: 0.06 },
    ],
  },
  {
    digits: 2,
    step: 0.2,
    steps: 6,
    title: "Server load",
    unit: "",
    waves: [
      {
        base: 0.55,
        bump: [20, 24, 0.45],
        name: "Load average",
        spread: 0.25,
      },
    ],
  },
  {
    step: 0.3,
    steps: 6,
    title: "Memory usage",
    unit: " GiB",
    waves: [
      { base: 1.55, bump: [15, 20, 0.08], name: "Used", spread: 0.1 },
      { base: 0.01, name: "ZFS ARC", spread: 0.01 },
      { base: 0.35, name: "Available", spread: 0.08 },
    ],
  },
  {
    step: 20,
    steps: 5,
    title: "Network traffic",
    unit: " KB/s",
    waves: [
      { base: 9.8, name: "Incoming", spread: 6 },
      { base: 70, bump: [30, 34, 18], name: "Outgoing", spread: 24 },
    ],
  },
];

/** The node's Summary tab: three meters, its details and its charts. */
export function NodeSummary() {
  return (
    <div className="lp-summary">
      <div className="grid gap-5 sm:grid-cols-3">
        {NODE_STATS.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>
      <NodeDetails />
      <Usage plots={NODE_PLOTS} />
    </div>
  );
}
