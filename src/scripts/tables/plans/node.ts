import {
  badge,
  named,
  none,
  num,
  state,
  strong,
  sub,
  text,
  toggle,
  usage,
  yes,
} from "../../lib/cells.ts";
import { esc } from "../../lib/dom.ts";
import { say, sentence } from "../../lib/wording.ts";
import { runState } from "../../pages/apt-history.ts";
import type { Plan } from "../plan.ts";
import { capital, day, expiry, hint, taskStatus, whenCell } from "../values.ts";

export const TASKS: Plan = [
  ["Start time", "starttime", 160, whenCell],
  ["End time", "endtime", 160, whenCell],
  ["User", "user", 150, sub],
  ["Description", "upid", 0, (_, __, stock) => text(stock)],
  ["Status", "status", 320, (_, { data }) => taskStatus(data)],
];

const SERVICE: Record<string, string> = { dead: "off", running: "on" };
export const SERVICES: Plan = [
  ["Name", "name", 220, strong],
  [
    "Status",
    "state",
    140,
    (_, __, stock) =>
      state(SERVICE[stock] ?? "warn", sentence(capital(stock)), true),
  ],
  [
    "Unit",
    "unit-state",
    140,
    (value) => sub(sentence(capital(String(value ?? "")))),
  ],
  ["Description", "desc", 0, sub],
];

const PORTS: Record<string, string> = {
  OVSBond: "ovs_bonds",
  OVSBridge: "ovs_ports",
  bond: "slaves",
  bridge: "bridge_ports",
};
const both = (a: unknown, b: unknown) => num([a, b].filter(Boolean).join(" "));

export const INTERFACES: Plan = [
  [
    "Name",
    "iface",
    170,
    (name, { data }) =>
      named(
        /bridge|bond|vlan/i.test(data.type)
          ? "ph:tree-structure"
          : "ph:arrows-left-right",
        name
      ),
  ],
  ["Type", "type", 150, (_, __, stock) => sub(sentence(stock))],
  ["Active", "active", 90, yes],
  ["Autostart", "autostart", 100, yes],
  ["VLAN aware", "bridge_vlan_aware", 110, yes],
  ["Ports", "type", 110, (type, { data }) => text(data[PORTS[type]])],
  ["CIDR", "cidr", 160, (v4, { data }) => both(v4, data.cidr6)],
  ["Gateway", "gateway", 130, (v4, { data }) => both(v4, data.gateway6)],
  [
    "Comment",
    "comments",
    0,
    function (words, { data }) {
      if (this.ptNew?.has(data.iface)) {
        return badge("warning", "New");
      }
      return words ? sub(String(words).trim()) : "";
    },
  ],
];

export const UPDATES: Plan = [
  ["Package", "Package", 240, strong],
  ["Current", "OldVersion", 180, num],
  [
    "New",
    "Version",
    180,
    (version) => `<span class="pt-tab-num">${esc(version)}</span>`,
  ],
  ["Description", "Title", 0, sub],
];

const RISKY = /(-no-subscription|test)\s*$/;
export const REPOSITORIES: Plan = [
  ["Enabled", "Enabled", 84, toggle],
  ["Type", "Types", 112, (types) => sub(types?.join(" "))],
  ["URI", "URIs", 0, (uris) => text(uris?.join(" "))],
  ["Suite", "Suites", 0, (suites) => sub(suites?.join(" ")), { flex: 0.74 }],
  [
    "Components",
    "Components",
    0,
    (components, { data }) => {
      const names = components?.join(" ");
      return data.Enabled && RISKY.test(names)
        ? badge("warning", names)
        : sub(names);
    },
    { flex: 0.4, minWidth: 190 },
  ],
  [
    "Origin",
    "Origin",
    92,
    (origin) => text(origin || say("Other", gettext("Other"))),
  ],
];

const DISK: Record<string, string> = {
  hdd: "HDD",
  nvme: "NVMe",
  partition: "Partition",
  ssd: "SSD",
  usb: "USB",
};
function health(value: string) {
  if (!value) {
    return none;
  }
  if (/PASSED|OK/i.test(value)) {
    return state("on", say("Passed", value));
  }
  return /unknown/i.test(value)
    ? state("warn", say("Unknown", value))
    : state("error", value);
}
export const DISKS: Plan = [
  [
    "Device",
    "devpath",
    190,
    (path, { data }) =>
      named(data.parttype || data.parent ? "ph:file" : "ph:hard-drive", path),
  ],
  ["Type", "disk-type", 90, (type) => sub(DISK[type] ?? type)],
  [
    "Usage",
    "used",
    110,
    (use) => (use ? text(use) : sub(say("Unused", gettext("No")))),
  ],
  ["Size", "size", 110, (_, __, stock) => num(stock)],
  ["GPT", "gpt", 80, yes],
  ["Model", "model", 0, sub],
  ["S.M.A.R.T.", "status", 120, health],
  [
    "Wearout",
    "wearout",
    170,
    (left) => (Ext.isNumeric(left) ? usage((100 - left) / 100) : none),
  ],
];

const ADDRESS = /^[\da-f.:]+$/i;
const isAddress = (name: string) => ADDRESS.test(name);
/** Names first, then addresses. */
function altNames(value: string | string[]) {
  const names = Ext.Array.from<string>(value);
  const list = [
    ...names.filter((name) => !isAddress(name)),
    ...names.filter(isAddress),
  ].join(", ");
  return hint(list, sub(list));
}
const commonName = (dn: string) => /CN=([^/]+)/.exec(dn)?.[1] ?? dn;

export const CERTIFICATES: Plan = [
  ["File", "filename", 160, strong],
  ["Issued to", "subject", 0, (dn) => hint(dn, text(commonName(dn)))],
  ["Issued by", "issuer", 0, (dn) => hint(dn, sub(commonName(dn)))],
  ["Valid since", "notbefore", 120, day],
  ["Expires", "notafter", 140, expiry],
  ["Names", "san", 0, altNames],
];

export const APT_RUNS: Plan = [
  ["Start time", "start-time", 150, whenCell],
  ["Changes", "packages", 0, (_, __, stock) => text(stock)],
  ["Status", "status", 130, (_, { data }) => runState(data)],
];
export const APT_PACKAGES: Plan = [
  ["Package", "package", 0, strong],
  ["Action", "action", 100, (_, __, stock) => sub(stock)],
  [
    "Version",
    "new-version",
    230,
    (_, { data }) => num(Proxmox.node.APTUtils.versionsText(data)),
  ],
  ["Old version", "old-version", 150, num, { hidden: true }],
];
