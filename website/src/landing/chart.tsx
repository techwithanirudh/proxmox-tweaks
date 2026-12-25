"use client";
import { useId, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";

import { minuteLabel } from "./data";

export interface Line {
  name: string;
  color: string;
  values: number[];
  format: (value: number) => string;
}

const W = 600;

const pathOf = (values: number[], top: number, h: number) =>
  values
    .map((value, i) => {
      const x = (i / (values.length - 1)) * W;
      const y = h - (Math.min(value, top) / top) * h;
      return `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join("");

function Legend({
  lines,
  hidden,
  at,
  onToggle,
}: {
  lines: Line[];
  hidden: Set<string>;
  at: number;
  onToggle: (name: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1">
      {lines.map((line) => {
        const off = hidden.has(line.name);
        const value = line.values[at] ?? 0;
        return (
          <button
            key={line.name}
            type="button"
            aria-pressed={!off}
            title={off ? `Show ${line.name}` : `Hide ${line.name}`}
            onClick={() => onToggle(line.name)}
            className={`flex h-4 items-center gap-2 text-xs font-medium whitespace-nowrap text-(--text) transition-opacity duration-[120ms] ${off ? "opacity-50" : ""}`}
          >
            <i
              className="size-2 rounded-full"
              style={{ background: line.color }}
            />
            {line.name}
            <b className="font-medium tabular-nums">{line.format(value)}</b>
          </button>
        );
      })}
    </div>
  );
}

interface Tick {
  value: number;
  label: string;
}

function Axis({
  ticks,
  top,
  height,
}: {
  ticks: Tick[];
  top: number;
  height?: number;
}) {
  const longest = ticks.reduce(
    (a, b) => (b.label.length > a.length ? b.label : a),
    ""
  );
  return (
    <div
      className="relative shrink-0 text-[11px] leading-none whitespace-nowrap"
      style={height ? { height } : { marginBottom: 22 }}
    >
      <span className="invisible tabular-nums" aria-hidden="true">
        {longest} –
      </span>
      {ticks.map((tick) => (
        <span
          key={tick.label}
          className="absolute right-0 -translate-y-1/2 text-(--subtle) tabular-nums"
          style={{ top: `${(1 - tick.value / top) * 100}%` }}
        >
          {tick.label} –
        </span>
      ))}
    </div>
  );
}

function Lines({
  lines,
  ticks,
  top,
  height,
}: {
  lines: Line[];
  ticks: Tick[];
  top: number;
  height: number;
}) {
  const id = useId();
  return (
    <svg
      className="absolute inset-0 size-full overflow-visible"
      viewBox={`0 0 ${W} ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        {lines.map((line, i) => (
          <linearGradient
            key={line.name}
            id={`${id}-${i}`}
            x1="0"
            x2="0"
            y1="0"
            y2="1"
          >
            <stop offset="0" stopColor={line.color} stopOpacity="0.35" />
            <stop offset="1" stopColor={line.color} stopOpacity="0.02" />
          </linearGradient>
        ))}
      </defs>
      {ticks.map((tick) => {
        const y = height - (tick.value / top) * height;
        return (
          <line
            key={tick.label}
            x1="0"
            x2={W}
            y1={y}
            y2={y}
            stroke="var(--grid)"
            strokeDasharray="4 3"
            vectorEffect="non-scaling-stroke"
          />
        );
      })}
      {lines.map((line, i) => {
        const d = pathOf(line.values, top, height);
        return (
          <g key={line.name}>
            <path
              d={`${d}L${W},${height}L0,${height}Z`}
              fill={`url(#${id}-${i})`}
            />
            <path
              d={d}
              fill="none"
              stroke={line.color}
              strokeWidth="2"
              strokeLinejoin="bevel"
              vectorEffect="non-scaling-stroke"
            />
          </g>
        );
      })}
    </svg>
  );
}

function Cursor({
  lines,
  at,
  x,
  top,
  text,
}: {
  lines: Line[];
  at: number;
  x: number;
  top: number;
  text: string;
}) {
  const flip = x > 60;
  return (
    <>
      <span
        className="pointer-events-none absolute inset-y-0 w-px bg-(--interact)"
        style={{ left: `${x}%` }}
      />
      {lines.map((line) => (
        <span
          key={line.name}
          className="pointer-events-none absolute size-2.5 -translate-1/2 rounded-full ring-2 ring-(--base)"
          style={{
            background: line.color,
            left: `${x}%`,
            top: `${(1 - Math.min(line.values[at] ?? 0, top) / top) * 100}%`,
          }}
        />
      ))}
      <div
        className="pointer-events-none absolute top-0 z-2 min-w-[150px] rounded-lg bg-(--base) px-2.5 py-2 text-xs shadow-[var(--ring),var(--float)]"
        style={{
          left: `${x}%`,
          transform: `translateX(${flip ? "calc(-100% - 12px)" : "12px"})`,
        }}
      >
        <time className="text-(--subtle) tabular-nums">{text}</time>
        {lines.map((line) => (
          <p
            key={line.name}
            className="mt-1.5 flex items-center gap-2 whitespace-nowrap"
          >
            <i
              className="size-2 rounded-full"
              style={{ background: line.color }}
            />
            {line.name}
            <b className="ml-auto pl-3 font-medium tabular-nums">
              {line.format(line.values[at] ?? 0)}
            </b>
          </p>
        ))}
      </div>
    </>
  );
}

function Plot({
  lines,
  hidden,
  top,
  ticks,
  height,
  grow = false,
  hover,
  onHover,
  label,
}: {
  lines: Line[];
  hidden: Set<string>;
  top: number;
  ticks: Tick[];
  height: number;
  grow?: boolean;
  hover: number | null;
  onHover: (at: number | null) => void;
  label: (i: number) => string;
}) {
  const count = lines[0]?.values.length ?? 1;
  const shown = lines.filter((line) => !hidden.has(line.name));
  const xOf = (i: number) => (i / (count - 1)) * 100;

  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const share = (event.clientX - box.left) / box.width;
    onHover(Math.round(Math.min(1, Math.max(0, share)) * (count - 1)));
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };
    const step = steps[event.key];
    if (step) {
      event.preventDefault();
      const from = hover ?? count - 1;
      onHover(Math.min(count - 1, Math.max(0, from + step)));
    }
  };

  return (
    <div className={`flex gap-2 ${grow ? "min-h-[190px] flex-1" : ""}`}>
      <Axis ticks={ticks} top={top} height={grow ? undefined : height} />
      <div className="flex min-w-0 flex-1 flex-col">
        <div
          role="slider"
          tabIndex={0}
          aria-label="Point in time"
          aria-valuemin={0}
          aria-valuemax={count - 1}
          aria-valuenow={hover ?? count - 1}
          aria-valuetext={label(hover ?? count - 1)}
          onPointerMove={onMove}
          onPointerLeave={() => onHover(null)}
          onKeyDown={onKeyDown}
          onBlur={() => onHover(null)}
          className={`relative cursor-crosshair touch-pan-y rounded-sm ${grow ? "flex-1" : ""}`}
          style={grow ? undefined : { height }}
        >
          <Lines lines={shown} ticks={ticks} top={top} height={height} />
          {hover !== null && (
            <Cursor
              lines={shown}
              at={hover}
              x={xOf(hover)}
              top={top}
              text={label(hover)}
            />
          )}
        </div>
        <div className="@container relative mt-1.5 h-4 text-[11px] text-(--subtle) tabular-nums">
          {[0, 10, 20, 30, 40, 50].map((minute) => (
            <span
              key={minute}
              className={`absolute ${minute ? "-translate-x-1/2" : "font-semibold"} ${minute % 20 ? "@max-[340px]:hidden" : ""}`}
              style={{ left: `${xOf(minute)}%` }}
            >
              {label(minute)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/** A usage chart: the legend prints each line's latest value, or the one under the pointer; click a name to hide its line. */
export function Chart({
  title,
  lines,
  top,
  ticks,
  height = 150,
  label = minuteLabel,
  flush = false,
}: {
  flush?: boolean;
  title: string;
  lines: Line[];
  top: number;
  ticks: Tick[];
  height?: number;
  label?: (i: number) => string;
}) {
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());
  const [hover, setHover] = useState<number | null>(null);
  const count = lines[0]?.values.length ?? 1;
  const toggle = (name: string) => {
    const next = new Set(hidden);
    if (next.has(name)) {
      next.delete(name);
    } else {
      next.add(name);
    }
    setHidden(next);
  };

  return (
    <section className={flush ? "flex h-full min-w-0 flex-col" : "lp-card"}>
      <header
        className={
          flush
            ? "flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-2 text-(--subtle)"
            : undefined
        }
      >
        <h3 className="text-sm leading-[21px] font-medium whitespace-nowrap">
          {title}
        </h3>
        <Legend
          lines={lines}
          hidden={hidden}
          at={hover ?? count - 1}
          onToggle={toggle}
        />
      </header>
      <div
        className={
          flush
            ? "flex flex-1 flex-col border-t border-(--fill) pt-5 pr-3 pb-3 pl-4"
            : "lp-inner pt-5 pr-3 pb-3 pl-4"
        }
      >
        <Plot
          lines={lines}
          hidden={hidden}
          top={top}
          ticks={ticks}
          height={height}
          grow={flush}
          hover={hover}
          onHover={setHover}
          label={label}
        />
      </div>
    </section>
  );
}
