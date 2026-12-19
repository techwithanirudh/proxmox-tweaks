import { esc } from "../dom.ts";
import { EDGE, hasData } from "./data.ts";
import type { Row, Series, View } from "./data.ts";
import { tickText, valueText } from "./text.ts";

const MIN = 60e3;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const MONTH = 30 * DAY;
const STEPS = [
  MIN,
  2 * MIN,
  5 * MIN,
  10 * MIN,
  15 * MIN,
  30 * MIN,
  HOUR,
  2 * HOUR,
  3 * HOUR,
  6 * HOUR,
  12 * HOUR,
  DAY,
  2 * DAY,
  7 * DAY,
  14 * DAY,
];

const valueAxis = ({ ticks, unit, y, left, right }: View) =>
  ticks
    .map((tick) => {
      const at = Math.round(y(tick * unit.divisor)) + 0.5;
      return `<path class="grid" d="M${left} ${at}H${right}"/><path class="tick" d="M${left - 5} ${at}h5"/><text x="${left - 15}" y="${at + 4}" text-anchor="end">${esc(tickText(tick, unit))}</text>`;
    })
    .join("");

function timeAxis({ rows, x, left, right, bottom }: View) {
  if (rows.length < 2) {
    return "";
  }
  const first = rows[0].t;
  const last = (rows.at(-1) as Row).t;
  const most = Math.max(2, (right - left) / 44);
  const gap = STEPS.find((step) => (last - first) / step <= most) ?? MONTH;
  const zone = new Date(first).getTimezoneOffset() * MIN;
  let out = "";
  for (
    let t = Math.ceil((first - zone) / gap) * gap + zone;
    t <= last;
    t += gap
  ) {
    const date = new Date(t);
    const strong =
      (gap < HOUR && date.getMinutes() === 0) ||
      (gap >= HOUR && gap < DAY && date.getHours() === 0);
    const at = Math.round(x(t)) + 0.5;
    if (at > left + 8 && at < right - 8) {
      const format = gap >= DAY || (strong && gap >= HOUR) ? "M j" : "H:i";
      out += `<path class="tick" d="M${at} ${bottom}v5"/><text x="${at}" y="${bottom + 18}" text-anchor="middle"${strong ? ' class="strong"' : ""}>${Ext.Date.format(date, format)}</text>`;
    }
  }
  return out;
}

/** A line breaks where Proxmox has no value, and so does the area below it. */
function line({ at, color, index }: Series, view: View, id: string) {
  const { rows, x, y, bottom } = view;
  let stroke = "";
  let area = "";
  let start: string | undefined;
  let end: string | undefined;
  const close = () => {
    if (start !== undefined) {
      area += `L${end} ${bottom}L${start} ${bottom}Z`;
    }
    start = undefined;
  };
  for (const row of rows) {
    const value = row.v[at];
    if (value == null) {
      close();
      continue;
    }
    const left = x(row.t).toFixed(1);
    const point = `${start === undefined ? "M" : "L"}${left} ${y(value).toFixed(1)}`;
    stroke += point;
    area += point;
    start ??= left;
    end = left;
  }
  close();
  return `<path d="${area}" fill="url(#${id}-${index})"/><path class="line" d="${stroke}" stroke="${color}"/>`;
}

const gradient = ({ color, index }: Series, id: string) =>
  `<linearGradient id="${id}-${index}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".4"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient>`;

export const legendHtml = (series: Series[], { rows, unit }: View) =>
  series
    .filter((s) => !rows.length || hasData(rows, s))
    .map(
      ({ at, color, name, off }) =>
        `<button type="button" data-i="${at}" aria-pressed="${!off}"><i style="background:${color}"></i><span>${esc(name)}</span><b>${esc(valueText(rows.at(-1)?.v[at], unit))}</b></button>`
    )
    .join("");

export const cursorHtml = (row: Row, { live, x, y, bottom }: View) => {
  const at = x(row.t);
  const dots = live.map((s) => {
    const value = row.v[s.at];
    return value == null
      ? ""
      : `<circle cx="${at}" cy="${y(value)}" r="3.5" fill="${s.color}"/>`;
  });
  return `<path d="M${at} ${EDGE}V${bottom}"/>${dots.join("")}`;
};

export const tipHtml = (row: Row, { live, unit }: View) =>
  `<time>${Ext.Date.format(new Date(row.t), "M j, H:i")}</time>${live.map(({ at, color, name }) => `<p><i style="background:${color}"></i><span>${esc(name)}</span><b>${esc(valueText(row.v[at], unit))}</b></p>`).join("")}`;

/** Everything inside the chart's SVG. */
export function chartSvg(view: View, id: string) {
  const { live } = view;
  const gradients = live.map((s) => gradient(s, id)).join("");
  const lines = live.map((s) => line(s, view, id)).join("");
  return `<defs>${gradients}</defs>${valueAxis(view)}${timeAxis(view)}${lines}<g class="cursor"></g>`;
}
