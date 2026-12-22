"use client";
import { useEffect, useRef, useState } from "react";

import { timeOf } from "./plots";
import type { StockLine, StockPlot } from "./plots";
import { Tool } from "./tool";

const HEIGHT = 316;
const TOP = 10;
const BOTTOM = 265;

const UNITS = ["", "k", "M", "G"];

function format(value: number, binary = false) {
  const base = binary ? 1024 : 1000;
  let left = value;
  let unit = 0;
  while (left >= base && unit < UNITS.length - 1) {
    left /= base;
    unit += 1;
  }
  const number = String(Number(left.toFixed(3)));
  const name = UNITS[unit] ?? "";
  return name ? `${number} ${name}${binary ? "i" : ""}` : number;
}

/** A round step that gives an axis at most eleven lines. */
function stepOf(top: number, binary = false) {
  if (binary) {
    return 2 ** Math.ceil(Math.log2(top / 11));
  }
  const rough = top / 10;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].find((size) => size * power >= rough) ?? 10;
  return step * power;
}

function ticksOf({ lines, binary }: StockPlot) {
  const top = Math.max(0, ...lines.flatMap((line) => line.values)) || 1;
  const step = stepOf(top, binary);
  const count = Math.ceil(top / step - 0.001);
  return {
    ticks: Array.from({ length: count + 1 }, (_, i) => i * step),
    top: count * step,
  };
}

interface Scale {
  x: (i: number) => number;
  y: (value: number) => number;
}

function Area({ line, x, y }: { line: StockLine } & Scale) {
  const points = line.values.map(
    (value, i) => `${x(i).toFixed(1)},${y(value).toFixed(1)}`
  );
  return (
    <>
      <path
        d={`M${x(0)},${BOTTOM}L${points.join("L")}L${x(59)},${BOTTOM}Z`}
        fill={line.color}
        opacity="0.6"
      />
      <path
        d={`M${points.join("L")}`}
        fill="none"
        stroke={`color-mix(in srgb, ${line.color}, #000 25%)`}
      />
    </>
  );
}

/** The point under the pointer, with its value, as Proxmox shows it. */
function Tip({
  plot,
  i,
  range,
  x,
  y,
}: { plot: StockPlot; i: number; range: string } & Scale) {
  const right = i > 30;
  return (
    <>
      <svg
        width="100%"
        height={HEIGHT}
        aria-hidden="true"
        className="absolute inset-0"
      >
        {plot.lines.map((line) => (
          <circle
            key={line.name}
            cx={x(i)}
            cy={y(line.values[i] ?? 0)}
            r="4"
            fill={line.color}
          />
        ))}
      </svg>
      <p
        className="st-tip"
        style={{
          left: x(i) + (right ? -12 : 12),
          translate: right ? "-100%" : undefined,
        }}
      >
        {plot.lines.map((line) => (
          <span key={line.name} className="block">
            {`${line.name}: ${format(line.values[i] ?? 0, plot.binary)}${plot.axis === "%" ? "%" : ""}`}
          </span>
        ))}
        {timeOf(range, i).join(" ")}
      </p>
    </>
  );
}

function Plotted({ plot, range }: { plot: StockPlot; range: string }) {
  const root = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(877);
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) {
      return;
    }
    const observer = new ResizeObserver(() => setWidth(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const { ticks, top } = ticksOf(plot);
  const labels = ticks.map((tick) => format(tick, plot.binary));
  const longest = Math.max(...labels.map((label) => label.length));
  const left = Math.round(17 + longest * 6.7 + (plot.axis ? 26 : 0));
  const right = width - 9;
  const x = (i: number) => left + ((right - left) * i) / 59;
  const y = (value: number) => BOTTOM - ((BOTTOM - TOP) * value) / top;
  const every = Math.max(1, Math.ceil(74 / ((right - left) / 59)));
  return (
    <div
      ref={root}
      className="st-plot"
      onPointerMove={(event) => {
        const from = event.currentTarget.getBoundingClientRect();
        const zoom = from.width / event.currentTarget.offsetWidth || 1;
        const i = Math.round(
          (((event.clientX - from.left) / zoom - left) / (right - left)) * 59
        );
        setAt(i >= 0 && i < 60 ? i : null);
      }}
      onPointerLeave={() => setAt(null)}
    >
      <svg width={width} height={HEIGHT} role="img" aria-label={plot.title}>
        <path
          className="lines"
          d={
            ticks.map((tick) => `M${left},${y(tick)}H${right}`).join("") +
            Array.from(
              { length: 60 },
              (_, i) => `M${x(i)},${TOP}V${BOTTOM}`
            ).join("")
          }
        />
        {plot.lines.map((line) => (
          <Area key={line.name} line={line} x={x} y={y} />
        ))}
        <path
          className="axis"
          d={`M${left},${TOP}V${BOTTOM}H${right}${ticks
            .map((tick) => `M${left - 5},${y(tick)}h5`)
            .join(
              ""
            )}${Array.from({ length: 60 }, (_, i) => `M${x(i)},${BOTTOM}v5`).join("")}`}
        />
        {ticks.map((tick, i) => (
          <text key={tick} x={left - 9} y={y(tick) + 4.5} textAnchor="end">
            {labels[i]}
          </text>
        ))}
        {Array.from({ length: Math.ceil(58 / every) }, (_, n) => {
          const [date, time] = timeOf(range, n * every);
          return (
            <text
              key={n}
              textAnchor="middle"
              x={x(n * every) + 2}
              y={BOTTOM + 20}
            >
              {date}
              <tspan x={x(n * every) + 2} dy="15">
                {time}
              </tspan>
            </text>
          );
        })}
        {plot.axis && (
          <text
            className="title"
            textAnchor="middle"
            transform={`translate(27,${(TOP + BOTTOM) / 2 + 9}) rotate(-90)`}
          >
            {plot.axis}
          </text>
        )}
      </svg>
      {at !== null && <Tip plot={plot} i={at} range={range} x={x} y={y} />}
    </div>
  );
}

/** One chart of a summary. The buttons over it turn its lines on and off. */
export function StockChart({
  plot,
  range,
}: {
  plot: StockPlot;
  range: string;
}) {
  const [off, setOff] = useState<string[]>([]);
  return (
    <section className="st-box-panel">
      <header>
        <h3>{plot.title}</h3>
        <span className="st-legend">
          {plot.lines.map(({ name, color }) => (
            <button
              key={name}
              type="button"
              aria-pressed={!off.includes(name)}
              onClick={() =>
                setOff(
                  off.includes(name)
                    ? off.filter((other) => other !== name)
                    : [...off, name]
                )
              }
            >
              <i style={{ background: color }} />
              {name}
            </button>
          ))}
        </span>
        <Tool kind="minus" label="Undo zoom" off />
      </header>
      <Plotted
        plot={{
          ...plot,
          lines: plot.lines.filter((line) => !off.includes(line.name)),
        }}
        range={range}
      />
    </section>
  );
}
