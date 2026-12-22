import { series } from "../data";
import type { Resource } from "../data";
import { guestOf, plotsOf } from "../guest";
import { NODE_PLOTS } from "../summary";
import type { Plot } from "../usage";

export interface StockLine {
  name: string;
  color: string;
  values: number[];
}

export interface StockPlot {
  title: string;
  /** The title on the value axis. */
  axis?: string;
  /** Whether values step by 1024 (64 Mi) and not by 1000 (64 M). */
  binary?: boolean;
  lines: StockLine[];
}

const GREEN = "#94ae0a";
const BLUE = "#115fa6";
const RED = "#a61120";
const YELLOW = "#ffd13e";
const COLORS = [GREEN, BLUE, RED, YELLOW];

const RANGES: Record<string, { seed: number; seconds: number }> = {
  Day: { seconds: 86_400, seed: 7 },
  Hour: { seconds: 3600, seed: 1 },
  Month: { seconds: 2_592_000, seed: 19 },
  Week: { seconds: 604_800, seed: 13 },
  Year: { seconds: 31_536_000, seed: 23 },
};
export const RANGE_NAMES = ["Hour", "Day", "Week", "Month", "Year"];

const LAST = Date.UTC(2026, 11, 22, 11, 59);

/** The date and time of a point, as Proxmox writes them under a chart. */
export function timeOf(range: string, i: number): [date: string, time: string] {
  const { seconds } = RANGES[range] ?? { seconds: 3600 };
  const at = new Date(LAST - ((59 - i) / 60) * seconds * 1000).toISOString();
  return [at.slice(0, 10), at.slice(11, 19)];
}

/** What a chart shows beside the numbers it shares with the restyled one. */
interface Extra {
  title: string;
  axis?: string;
  scale?: number;
  binary?: boolean;
  /** A flat line at the most there is, drawn first. */
  total?: [name: string, value: number];
  names?: string[];
}

function convert(
  plot: Plot,
  extra: Extra,
  seed: number,
  lift: number
): StockPlot {
  const { title, axis, binary, scale = 1, total, names } = extra;
  const lines = plot.waves.map((wave, i) => ({
    name: names?.[i] ?? wave.name,
    values: series(
      seed + i * 3 + plot.title.length,
      wave.base * lift,
      wave.spread,
      wave.bump
    ).map((value) => value * scale),
  }));
  const all = total
    ? [
        { name: total[0], values: Array.from({ length: 60 }, () => total[1]) },
        ...lines,
      ]
    : lines;
  return {
    axis,
    binary,
    lines: all.map((line, i) => ({ ...line, color: COLORS[i] ?? GREEN })),
    title,
  };
}

const MIB = 1024 ** 2;
const GIB = 1024 ** 3;

const NODE: Extra[] = [
  { axis: "%", title: "CPU Usage" },
  { axis: "Load average", title: "Server Load" },
  {
    axis: "Bytes",
    binary: true,
    scale: GIB,
    title: "Memory Usage",
    total: ["Total", 1.92 * GIB],
  },
  { scale: 1000, title: "Network Traffic" },
];

const guestExtras = (memory: number): Extra[] => [
  { axis: "%", title: "CPU Usage" },
  {
    axis: "Bytes",
    binary: true,
    scale: MIB,
    title: "Memory Usage",
    total: ["Total", memory * MIB],
  },
  { scale: 1000, title: "Network Traffic" },
  { title: "Disk IO" },
];

/** The charts under the usual ones that show how long tasks wait. They stay near zero here. */
const stalls = (seed: number): StockPlot[] =>
  ["CPU", "IO", "Memory"].map((what, i) => ({
    axis: "%",
    lines: [
      {
        color: YELLOW,
        name: "Some",
        values: series(seed + 40 + i, 0.02, 0.05),
      },
      { color: RED, name: "Full", values: series(seed + 50 + i, 0.004, 0.02) },
    ],
    title: `${what} Pressure Stall`,
  }));

export interface View {
  range: string;
  peak: boolean;
}

const startOf = ({ range, peak }: View) =>
  (RANGES[range]?.seed ?? 1) + (peak ? 100 : 0);

const zip = (plots: Plot[], extras: Extra[], seed: number, { peak }: View) =>
  plots.flatMap((plot, i) => {
    const extra = extras[i];
    return extra ? [convert(plot, extra, seed, peak ? 1.12 : 1)] : [];
  });

export const nodeCharts = (view: View) => [
  ...zip(NODE_PLOTS, NODE, startOf(view), view),
  ...stalls(startOf(view)),
];

/** A guest's charts, flat at zero while it is stopped. */
export function guestCharts(item: Resource, view: View): StockPlot[] {
  const guest = guestOf(item);
  if (!guest) {
    return [];
  }
  const seed = Number(item.id) + startOf(view);
  const charts = [
    ...zip(plotsOf(guest), guestExtras(guest.memory[1]), seed, view),
    ...stalls(seed),
  ];
  return item.running
    ? charts
    : charts.map((chart) => ({
        ...chart,
        lines: chart.lines.map((line) =>
          line.name === "Total"
            ? line
            : { ...line, values: line.values.map(() => 0) }
        ),
      }));
}

export const storageCharts = (total: number, used: number): StockPlot[] => [
  {
    axis: "Bytes",
    lines: (
      [
        ["Total Size", total, GREEN],
        ["Used Size", used, BLUE],
      ] as const
    ).map(([name, value, color]) => ({
      color,
      name,
      values: Array.from({ length: 60 }, () => value),
    })),
    title: "Usage",
  },
];
