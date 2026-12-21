import { num, state, strong, sub, usage, yes } from "../../lib/cells.ts";
import { tip } from "../../lib/dom.ts";
import { say } from "../../lib/wording.ts";
import type { Plan } from "../plan.ts";

const bytes = (value: number) => num(Proxmox.Utils.render_size(value));

const DAEMON: Record<string, [status: string, text: string]> = {
  active: ["on", "Active"],
  running: ["on", "Running"],
  standby: ["off", "Standby"],
  "standby-replay": ["off", "Standby, replaying"],
  stopped: ["error", "Stopped"],
  unknown: ["off", "Unknown"],
};
function daemonState(value: unknown, { data }: Ext.data.Model) {
  const [status, text] = DAEMON[String(value).replace(/^up:/, "")] ?? [
    "warn",
    value,
  ];
  return state(status, data.fs_name ? `${text}, ${data.fs_name}` : text, true);
}

export const DAEMONS: Plan = [
  [
    "Name",
    "name",
    0,
    function (name) {
      return strong(`${this.type}.${name}`);
    },
  ],
  ["Host", "host", 160, sub],
  ["Status", "state", 190, daemonState],
  ["Quorum", "quorum", 100, yes, { optional: true }],
  ["Address", "addr", 200, num],
  ["Version", "version", 120, num],
];

const DISK: Record<string, string> = { hdd: "HDD", nvme: "NVMe", ssd: "SSD" };

/** The fields the OSD cells read off a row. */
interface Osd {
  apply_latency_ms: number;
  commit_latency_ms: number;
  in: number;
  type: string;
}

const osd =
  <V>(cell: (value: V, data: Osd) => string) =>
  (value: V, { data }: Ext.data.Model) =>
    data.type === "osd" ? cell(value, data) : "";

function osdState(value: string, data: Osd) {
  const down = value === "down";
  const status = data.in ? "on" : "warn";
  return state(
    down ? "error" : status,
    `${down ? "Down" : "Up"}, ${data.in ? "in" : "out"}`,
    true
  );
}

function osdVersion(this: Ext.panel.Table, version: string) {
  if (!version) {
    return "";
  }
  const newest = this.lookupViewModel()?.get("maxversion");
  return newest && version !== newest
    ? `<span ${tip(say(`Older than ${newest}`, newest))}>${state("warn", version, true)}</span>`
    : num(version);
}

function latency(_: unknown, data: Osd) {
  const { apply_latency_ms: apply, commit_latency_ms: commit } = data;
  return num(apply === commit ? `${apply} ms` : `${apply} / ${commit} ms`);
}

export const OSDS: Plan = [
  ["Name", "name", 0, null],
  ["Class", "device_class", 80, osd((type) => sub(DISK[type] ?? type))],
  ["Status", "status", 130, osd(osdState)],
  ["Version", "version", 110, osdVersion],
  [
    "Weight",
    "crush_weight",
    90,
    osd((weight) => num(Ext.util.Format.number(weight, "0.00##"))),
  ],
  ["Used", "percent_used", 170, osd((percent) => usage(percent / 100))],
  ["Size", "total_space", 100, osd(bytes)],
  ["Latency", "apply_latency_ms", 100, osd(latency)],
  ["PGs", "pgs", 70, osd(num)],
];

const AUTOSCALER: Record<string, string> = {
  off: "Off",
  on: "On",
  warn: "Warn only",
};

export const POOLS: Plan = [
  [
    "Name",
    "pool_name",
    0,
    strong,
    {
      summaryRenderer: () => strong(say("Total", gettext("Total"))),
      summaryType: "count",
    },
  ],
  ["ID", "pool", 60, num],
  [
    "Copies",
    "size",
    110,
    (copies, { data }) => num(`${copies}, min ${data.min_size}`),
  ],
  ["PGs", "pg_num", 70, num],
  ["Optimal PGs", "pg_num_final", 110, (count) => num(count || "")],
  [
    "Autoscaler",
    "pg_autoscale_mode",
    110,
    (mode) => sub(AUTOSCALER[mode] ?? mode),
  ],
  ["CRUSH rule", "crush_rule_name", 160, sub],
  ["Size", "bytes_used", 110, bytes],
  ["Used", "percent_used", 150, usage],
];
