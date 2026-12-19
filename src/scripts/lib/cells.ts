import { dot, esc, icon } from "./dom.ts";
import { say } from "./wording.ts";

/** What a table's cells are drawn with. Each takes a value and gives HTML. */

export const none = '<span class="pt-sub">–</span>';
const some = (v: unknown) =>
  v !== undefined && v !== null && v !== "" && v !== "-";

export const sub = (v: unknown) =>
  some(v) ? `<span class="pt-sub">${esc(v)}</span>` : none;
export const num = (v: unknown) =>
  some(v) ? `<span class="pt-num">${esc(v)}</span>` : none;
export const text = (v: unknown) => (some(v) ? esc(v) : none);
export const strong = (v: unknown) =>
  `<span class="pt-strong">${esc(v)}</span>`;
export const named = (ico: string, v: unknown) =>
  `<span class="pt-named">${icon(ico)}<span>${esc(v)}</span></span>`;
export const yes = (v: unknown) =>
  v
    ? say("Yes", gettext("Yes"))
    : `<span class="pt-sub">${say("No", gettext("No"))}</span>`;
export const toggle = (v: unknown) =>
  `<span class="pt-switch" role="switch" aria-checked="${!!v}"></span>`;

export const state = (status: string, v: unknown, quiet?: boolean) =>
  `<span class="pt-state">${dot(status)}<span class="${quiet ? "pt-sub" : ""}">${esc(v)}</span></span>`;
export const badge = (kind: string, v: unknown) =>
  `<span class="pt-badge ${kind}">${esc(v)}</span>`;

export const meter = (percent: number, cls = "") =>
  `<span class="pt-meter ${cls} ${percent > 80 ? "high" : ""}" role="meter" aria-valuenow="${Math.round(percent)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${Math.min(100, Math.max(0, percent))}%"></i></span>`;
export const usage = (fraction: number) =>
  Number.isFinite(fraction) && fraction >= 0
    ? `<span class="pt-usage">${meter(fraction * 100, "thin")}<span class="pt-num">${(fraction * 100).toFixed(1)}%</span></span>`
    : none;
