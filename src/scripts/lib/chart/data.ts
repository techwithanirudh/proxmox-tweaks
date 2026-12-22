import { say, sentence } from "../wording.ts";
import { textWidth, tickText } from "./text.ts";
import type { Unit } from "./text.ts";

/** An RRD chart, or a stand-in made from the parts the cards read. */
export type Chart = Pick<
  Proxmox.widget.RRDChart,
  "fieldTitles" | "fields" | "getStore" | "title" | "titleText" | "unit"
> &
  Partial<Pick<Proxmox.widget.RRDChart, "onLegendChange" | "powerOfTwo">>;

export interface Series {
  field: string;
  name: string;
  color: string;
  index: number;
  at: number;
  off: boolean;
}
export interface Row {
  t: number;
  v: (number | undefined)[];
}
export interface View {
  rows: Row[];
  live: Series[];
  unit: Unit;
  ticks: number[];
  left: number;
  right: number;
  bottom: number;
  x: (time: number) => number;
  y: (value: number) => number;
}

const COLORS = ["#4290F0", "#8D58EE", "#50C3B6", "#F5B647"];
const ERRORS = "#E5484D";
export const EDGE = 24;
const CAPACITY = /^(total|maxmem|memtotal)$/;
const UNITS = ["", "K", "M", "G", "T", "P"];

const ROUND = [
  [1.5, 1],
  [2.5, 2],
  [4, 3],
  [7, 5],
];

const niceStep = (span: number) => {
  const raw = span / 5 || 1;
  const power = 10 ** Math.floor(Math.log10(raw));
  const lead = raw / power;
  const [, round] = ROUND.find(([below]) => lead < below) ?? [0, 10];
  return round * power;
};
export function seriesOf(chart: Chart): Series[] {
  const series = chart.fields
    .map((f, index: number) => ({
      field: f.yField ?? f,
      index,
      name: sentence(f.title ?? chart.fieldTitles?.[index] ?? f),
      off: !!f.hidden,
    }))
    .filter(
      ({ field }: Pick<Series, "field">) =>
        !CAPACITY.test(field) && typeof field === "string"
    )
    .map((s, at: number) => ({
      ...s,
      at,
      color: s.field === "errors" ? ERRORS : COLORS[at % COLORS.length],
    }));
  if (series.length === 1 && /^used/i.test(series[0].name)) {
    series[0].name = say("Used", series[0].name);
  }
  return series;
}

function unitOf(chart: Chart, series: Series[], max: number): Unit {
  const bytes =
    /^bytes/.test(chart.unit) ||
    /net|disk/.test(String(chart.fields[0]?.yField ?? chart.fields[0]));
  if (!bytes) {
    return { divisor: 1, suffix: chart.unit === "percent" ? "%" : "" };
  }
  const base = chart.powerOfTwo || chart.unit === "bytes" ? 1024 : 1000;
  const rate = /net|disk|reads/.test(series[0].field) && chart.unit !== "bytes";
  let power = 0;
  let divisor = 1;
  while (max / divisor >= base && power < UNITS.length - 1) {
    divisor *= base;
    power++;
  }
  const binary = power && base === 1024 ? "i" : "";
  return {
    divisor,
    suffix: ` ${UNITS[power]}${binary}B${rate ? "/s" : ""}`,
  };
}

const ticksUpTo = (top: number) => {
  const step = niceStep(top);
  const ticks: number[] = [];
  for (let y = 0; y < top + step * 0.999; y += step) {
    ticks.push(+y.toFixed(6));
  }
  return ticks;
};

const rowsOf = (chart: Chart, series: Series[]): Row[] =>
  chart
    .getStore()
    .getRange()
    .map(({ data }) => ({
      t: +new Date(data.time),
      v: series.map((s) => data[s.field]),
    }))
    .filter((row: Row) => row.t)
    .sort((a: Row, b: Row) => a.t - b.t);

export const hasData = (rows: Row[], { at }: Series) =>
  rows.some((row) => row.v[at] != null);

export function viewOf(
  chart: Chart,
  series: Series[],
  svg: Element,
  [width, height]: [number, number]
): View {
  const rows = rowsOf(chart, series);
  const live = series.filter((s) => !s.off && hasData(rows, s));
  const max = Math.max(
    0,
    ...live.flatMap(({ at }) => rows.map((row) => row.v[at] ?? 0))
  );
  const unit = unitOf(chart, series, max);
  const ticks = ticksUpTo(max / unit.divisor || 1);
  const widest = Math.max(
    ...ticks.map((y) => textWidth(svg, tickText(y, unit)))
  );
  const left = Math.ceil(widest) + 16;
  const right = width - EDGE;
  const bottom = height - EDGE;
  const first = rows[0]?.t ?? 0;
  const span = (rows.at(-1)?.t ?? 1) - first || 1;
  const top = ticks.at(-1) as number;
  return {
    bottom,
    left,
    live,
    right,
    rows,
    ticks,
    unit,
    x: (time) => left + ((time - first) / span) * (right - left),
    y: (value) => bottom - (value / unit.divisor / top) * (bottom - EDGE),
  };
}
