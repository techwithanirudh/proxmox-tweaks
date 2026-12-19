import {
  named,
  none,
  num,
  state,
  strong,
  sub,
  text,
  yes,
} from "../../lib/cells.ts";
import { esc, tip } from "../../lib/dom.ts";
import { say } from "../../lib/wording.ts";
import type { Plan, PlanColumn } from "../plan.ts";
import {
  anyOf,
  guestNames,
  retention,
  schedule,
  taskStatus,
} from "../values.ts";

const never = () => sub(say("Never", gettext("never")));

/** "root@pam" is two columns. */
const userColumns = (realmWidth: number): PlanColumn[] => [
  [
    "User name",
    "userid",
    0,
    (id) => named("ph:user", id.replace(/@[^@]*$/, "")),
  ],
  ["Realm", "userid", realmWidth, (id) => sub(id.replace(/^.*@/, ""))],
];

export const USERS: Plan = [
  ...userColumns(130),
  [
    "Name",
    "firstname",
    180,
    (_, { data }) =>
      text([data.firstname, data.lastname].filter(Boolean).join(" ")),
  ],
  [
    "Groups",
    "groups",
    160,
    (groups) => text(Array.isArray(groups) ? groups.join(", ") : groups),
  ],
  [
    "Two factor",
    "keys",
    130,
    (_, __, stock) => yes(stock && !/^no$/i.test(stock)),
  ],
  [
    "Expires",
    "expire",
    130,
    (end) => {
      const date = end instanceof Date ? end : new Date(end * 1000);
      return end ? num(Ext.Date.format(date, "M d")) : never();
    },
  ],
  ["Enabled", "enable", 110, yes],
];

export const TOKENS: Plan = [
  ...userColumns(100),
  ["Token", "tokenid", 240, text],
  ["Comment", "comment", 240, sub],
  ["Expires", "expire", 130, (end, _, stock) => (+end ? num(stock) : never())],
  ["Privilege separation", "privsep", 170, (on) => yes(+on)],
];

const REALMS: Record<string, string> = {
  ad: "Active Directory",
  ldap: "LDAP",
  openid: "OpenID Connect",
  pam: "Linux PAM",
  pve: "Proxmox VE",
};
export const REALM: Plan = [
  ["Realm", "realm", 160, strong],
  ["Type", "type", 160, (type) => sub(REALMS[type] ?? type)],
  ["Two factor", "tfa", 130, sub],
  ["Comment", "comment", 0, sub],
];

export const STORAGES: Plan = [
  ["ID", "storage", 180, (id) => named("ph:database", id)],
  ["Type", "type", 130, (_, __, stock) => sub(stock)],
  ["Content", "content", 0, (_, __, stock) => text(stock)],
  ["Path or target", ["path", "location"], 180, (_, __, stock) => sub(stock)],
  ["Shared", "shared", 100, yes],
  ["Enabled", "disable", 100, (off) => yes(!off)],
];

function selection(ids: unknown, _: unknown, stock: string) {
  const all = stock === `-- ${gettext("All")} --`;
  return text(
    guestNames(ids) || (all ? say("All guests", gettext("All")) : stock)
  );
}
export const BACKUP_JOBS: Plan = [
  [
    "Schedule",
    "schedule",
    170,
    (rule) => `<span ${tip(rule)}>${esc(say(schedule(rule), rule))}</span>`,
  ],
  [
    "Next run",
    "next-run",
    170,
    (seconds) =>
      num(seconds ? Ext.Date.format(new Date(seconds * 1000), "M d H:i") : ""),
  ],
  ["Selection", "vmid", 0, selection],
  ["Storage", "storage", 120, sub],
  [
    "Retention",
    "prune-backups",
    200,
    (rules, _, stock) =>
      sub(retention(rules) || say("Set by the storage", stock)),
  ],
  ["Comment", "comment", 170, sub],
  ["Enabled", "enabled", 100, null, { align: "right" }],
];

const DIRECTION: Record<string, string> = {
  forward: "Forward",
  group: "Group",
  in: "In",
  out: "Out",
};
const ACTION: Record<string, [status: string, text: string]> = {
  ACCEPT: ["on", "Accept"],
  DROP: ["error", "Drop"],
  REJECT: ["warn", "Reject"],
};
const address = (value: unknown) => (value ? num(value) : anyOf(""));

export const FIREWALL_RULES: Plan = [
  ["On", "enable", 72, null],
  ["Direction", "type", 90, (type) => sub(DIRECTION[type] ?? type)],
  [
    "Action",
    "action",
    110,
    (name) => state(...(ACTION[name] ?? ["off", name])),
  ],
  ["Macro", "macro", 90, text],
  ["Interface", "iface", 100, anyOf, { optional: true }],
  ["Protocol", "proto", 90, anyOf],
  ["Source", "source", 150, address],
  ["Destination", "dest", 130, address],
  ["Port", "dport", 80, num],
  ["Comment", "comment", 0, (words) => (words ? sub(words) : "")],
];

const time = (date: Date) => num(Ext.Date.format(date, "M d H:i:s"));
/** The list at the bottom of every page. */
export const RECENT_TASKS: Plan = [
  ["Start time", "starttime", 152, time],
  [
    "End time",
    "endtime",
    144,
    (date, { data }) => (data.status || data.endtime ? time(date) : none),
  ],
  ["Node", "node", 96, num],
  ["User name", "user", 104, num],
  [
    "Description",
    "upid",
    0,
    (_, __, stock) => `<span class="pt-tab-num">${esc(stock)}</span>`,
  ],
  ["Status", "status", 336, (_, { data }) => taskStatus(data)],
  ["", "caret", 58, () => '<i class="pt-go"></i>'],
];
