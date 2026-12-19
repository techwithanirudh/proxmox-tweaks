import { meter } from "./cells.ts";
import { esc, icon, strip, tip } from "./dom.ts";

interface Tile {
  label: string;
  value: unknown;
  note?: string;
  /** Draws a meter. */
  percent?: number;
}
type Column = [title: string, width?: number];

export const size = (b: number): string =>
  b > 0 ? Proxmox.Utils.render_size(b) : "0";
const pair = (used: number, max: number) => {
  const a = size(used);
  const b = size(max);
  const unit = b.split(" ")[1];
  return `${a.endsWith(` ${unit}`) ? a.slice(0, -unit.length - 1) : a} of ${b}`;
};
export const share = (used: number, max: number, digits = 2) => {
  const p = max > 0 ? (used / max) * 100 : 0;
  return { value: `${p.toFixed(digits)}%`, percent: p, note: pair(used, max) };
};
export const long = (s: number): string =>
  s > 0 ? Proxmox.Utils.format_duration_long(s) : "";

export const tiles = (items: Tile[]) =>
  `<div class="pt-tiles" style="--n:${items.length}">${items.map((t) => `<section class="pt-tile${t.percent === undefined ? " plain" : ""}"><p>${esc(t.label)}</p><p class="v"><b>${esc(t.value)}</b>${t.note ? `<span ${tip(t.note)}>${esc(t.note)}</span>` : ""}</p>${t.percent === undefined ? "" : meter(t.percent)}</section>`).join("")}</div>`;
export const card = (
  cls: string,
  title: string,
  action: string | undefined,
  body: string
) =>
  `<section class="pt-card ${cls}"><header><h3>${esc(title)}</h3>${action ? `<span class="act">${action}</span>` : ""}</header><div class="in">${body}</div></section>`;
export const facts = (
  title: string,
  rows: [label: string, value?: string][],
  wide?: boolean,
  action?: string
) =>
  card(
    `pt-facts${wide ? " wide" : ""}`,
    title,
    action,
    rows
      .filter(([, v]) => v !== undefined && v !== "")
      .map(
        ([k, v]) =>
          `<span class="k">${esc(k)}</span><span ${tip(strip(v))}>${v}</span>`
      )
      .join("")
  );
export const small = (act: string, text: string) =>
  `<button type="button" class="pt-btn ghost sm flush" data-act="${act}">${esc(text)}</button>`;
export const heading = (text: string, right = "") =>
  `<div class="pt-heading"><h2>${esc(text)}</h2><div>${right}</div></div>`;
export const bannerRow = (title: string, note: string, action = "") =>
  `<div role="status">${icon("ph:warning-fill", 14)}<div><p>${esc(title)}</p><p>${esc(note)}</p></div>${action}</div>`;
export const bannerHtml = (title: string, note: string) =>
  `<div class="pt-banner">${bannerRow(title, note)}</div>`;

export const bone = (width: number) =>
  `<i class="pt-bone" style="width:${width}px"></i>`;
/** What a page shows until Proxmox answers. Labels known up front are real. */
export const waitTiles = (labels: string[], metered = labels) =>
  `<div class="pt-tiles" style="--n:${labels.length}">${labels.map((l) => `<section class="pt-tile${metered.includes(l) ? "" : " plain"}"><p>${esc(l)}</p><p class="v">${bone(112)}</p>${metered.includes(l) ? meter(0) : ""}</section>`).join("")}</div>`;
export const waitFacts = (title: string, count: number, wide?: boolean) =>
  facts(
    title,
    Array.from({ length: count }, (_, i) => [
      "",
      bone([168, 96, 136, 72][i % 4]),
    ]),
    wide
  ).replaceAll('<span class="k"></span>', `<span class="k">${bone(64)}</span>`);
/** `cols` holds a title and a width for each column. `rows` holds the cells. */
export const table = (
  title: string,
  cols: Column[],
  rows: { attrs?: string; cells: string[] }[]
) =>
  card(
    "pt-grid-card",
    title,
    "",
    `<table><colgroup>${cols.map(([, w]) => `<col${w ? ` style="width:${w}px"` : ""}>`).join("")}</colgroup><thead><tr>${cols.map(([n]) => `<th>${n}</th>`).join("")}</tr></thead><tbody>${rows.map(({ attrs = "", cells }) => `<tr${attrs}>${cells.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`
  );
export const waitTable = (title: string, cols: Column[]) =>
  table(title, cols, [
    { cells: cols.map(([, w]) => bone(Math.min(w || 136, 136) * 0.6)) },
  ]);
