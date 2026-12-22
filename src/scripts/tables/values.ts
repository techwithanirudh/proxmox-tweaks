import { num, state, sub, usage, none } from "../lib/cells.ts";
import { tip } from "../lib/dom.ts";
import { say } from "../lib/wording.ts";
import { taskState } from "../shell/tasks.ts";

export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const hint = (full: unknown, html: string) =>
  `<span ${tip(full)}>${html}</span>`;

const asDate = (value: unknown) => {
  if (value instanceof Date) {
    return value;
  }
  return typeof value === "number"
    ? new Date(value * 1000)
    : new Date(String(value).replace(" ", "T"));
};
/** A date, or the value as it came when it is not one. */
function when(value: string | number) {
  const date = value ? asDate(value) : undefined;
  return date && !Number.isNaN(+date)
    ? Ext.Date.format(date, "M d H:i:s")
    : value || "";
}
export const whenCell = (value: string | number) => num(when(value));

const dayOf = (seconds: number) =>
  Ext.Date.format(new Date(seconds * 1000), "M j, Y");
export const day = (seconds: number) =>
  hint(when(seconds), num(dayOf(seconds)));

const WEEK = 7 * 86_400;
export function expiry(end: number, { data }: Ext.data.Model) {
  const left = end - Date.now() / 1000;
  if (left > Math.min(WEEK, (end - data.notbefore) / 4)) {
    return day(end);
  }
  return hint(when(end), state(left < 0 ? "error" : "warn", dayOf(end), true));
}

export const share = (used: number, max: number) =>
  used > 0 && max > 0 ? usage(used / max) : none;

export function taskStatus(task: { status?: string }) {
  const status = taskState(task);
  if (status === "run") {
    return state("warn", say("Running", gettext("running")), true);
  }
  if (status === "on") {
    return state(status, "OK", true);
  }
  return `<span class="pt-fail ${status}" ${tip(task.status)}>${state(status, task.status)}</span>`;
}

export const guestNames = (ids: unknown) =>
  String(ids ?? "")
    .split(",")
    .filter(Boolean)
    .map((id) => {
      const name = PVE.data.ResourceStore.guestName?.(id);
      return name?.replace(/^\d+ \((.*)\)$/, "$1") || id;
    })
    .join(", ");

/** Undefined for a day it does not know; dayNames checks for that first. */
const dayName = (short: string) =>
  Ext.Date.dayNames.find(
    (name: string) => name.slice(0, 3).toLowerCase() === short
  ) as string;

function dayNames(days: string) {
  const ranges = days.split(",").map((range) => range.split("..").map(dayName));
  if (ranges.flat().some((name) => !name)) {
    return;
  }
  const [first, ...more] = ranges;
  return more.length
    ? ranges
        .map((range) => range.map((name) => name.slice(0, 3)).join(" to "))
        .join(", ")
    : first.join(" to ");
}

export function schedule(value: unknown): string {
  const stock = value as string;
  const rule = String(value ?? "")
    .trim()
    .toLowerCase();
  const [, minutes] = rule.match(/^\*\/(?:0\/)?(\d+)$/) ?? [];
  if (minutes) {
    return `Every ${minutes} minutes`;
  }
  const [, days, hour, minute] =
    rule.match(/^(?:([a-z.,]+) )?(\d{1,2}):(\d\d)$/) ?? [];
  if (!hour) {
    return stock;
  }
  const time = `${hour.padStart(2, "0")}:${minute}`;
  if (!days || days === "mon..sun") {
    return `Daily at ${time}`;
  }
  const names = dayNames(days);
  return names ? `${names} at ${time}` : stock;
}

const KEEP = ["last", "hourly", "daily", "weekly", "monthly", "yearly"];
export function retention(value?: string | Record<string, unknown>) {
  const rules =
    typeof value === "string"
      ? Object.fromEntries(value.split(",").map((rule) => rule.split("=")))
      : (value ?? {});
  if (rules["keep-all"]) {
    return "Keep all";
  }
  return capital(
    KEEP.filter((name) => rules[`keep-${name}`])
      .map((name) => `${name} ${rules[`keep-${name}`]}`)
      .join(", ")
  );
}

export const anyOf = (value: unknown) =>
  sub(value || say("Any", gettext("any")));
