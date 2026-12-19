import {
  named,
  none,
  num,
  state,
  strong,
  sub,
  text,
  usage,
  yes,
} from "../../lib/cells.ts";
import { dot } from "../../lib/dom.ts";
import { isGuest, resourceIcon, resourceName } from "../../lib/resources.ts";
import { say, sentence } from "../../lib/wording.ts";
import type { Plan } from "../plan.ts";
import { capital, guestNames, share, whenCell } from "../values.ts";

const fileName = (volume: unknown) => String(volume).replace(/^.*[:/]/, "");
const fileSize = (bytes: number) => num(Proxmox.Utils.format_size(bytes));

function resourceState(value: string | undefined, { data }: any) {
  const word = capital(value || "unknown");
  if (isGuest(data)) {
    return state(
      value === "running" ? "on" : "off",
      data.template ? "Template" : sentence(word),
      true
    );
  }
  if (/^(available|ok|online)$/.test(value ?? "")) {
    return state("on", value === "ok" ? "OK" : word, true);
  }
  return state(
    /^(error|offline)$/.test(value ?? "") ? "error" : "off",
    word,
    true
  );
}

export const RESOURCES: Plan = [
  [
    "Name",
    "text",
    0,
    (_, { data }, stock) =>
      named(resourceIcon(data), resourceName(data, stock)),
  ],
  ["ID", "vmid", 80, (id, { data }) => num(isGuest(data) ? id : "")],
  ["Status", "status", 130, resourceState],
  ["Disk", "diskuse", 170, (_, { data }) => share(data.disk, data.maxdisk)],
  ["Memory", "memuse", 170, (_, { data }) => share(data.mem, data.maxmem)],
  ["CPU", "cpu", 170, (load, { data }) => (data.uptime ? usage(load) : none)],
  [
    "Uptime",
    "uptime",
    140,
    (seconds) =>
      num(
        seconds
          ? Proxmox.Utils.render_uptime(seconds).replace(/:\d\d$/, "")
          : ""
      ),
  ],
];

export const CONTAINER_NETWORK: Plan = [
  ["ID", "id", 70, strong],
  ["Name", "name", 68, text],
  ["Bridge", "bridge", 76, text],
  ["Firewall", "firewall", 78, (on) => yes(+on)],
  ["VLAN tag", "tag", 84, sub],
  ["MAC address", "hwaddr", 160, num],
  ["IP address", "ip", 0, null, { tdCls: "pt-wrap" }],
  ["Gateway", "gw", 92, (_, __, stock) => num(stock)],
  ["MTU", "mtu", 56, sub],
  ["Disconnected", "link_down", 126, (down) => yes(+down)],
];

export const BACKUPS: Plan = [
  [
    "Name",
    "volid",
    0,
    (volume, { data }) =>
      named(data.protected ? "ph:lock-simple" : "ph:file", fileName(volume)),
  ],
  ["Notes", "notes", 160, sub],
  ["Date", "vdate", 170, (date, { data }) => whenCell(date || data.ctime)],
  ["Format", "format", 110, sub],
  ["Size", "size", 110, fileSize, { align: "right" }],
];

export const DISK_IMAGES: Plan = [
  ["Name", "text", 0, (volume) => named("ph:hard-drive", fileName(volume))],
  ["Guest", "vmid", 200, (id) => text(guestNames(id))],
  ["Date", "vdate", 190, (date, { data }) => whenCell(date || data.ctime)],
  ["Format", "format", 110, sub],
  ["Size", "size", 130, fileSize, { align: "right" }],
];

/** The last row of the snapshots is the guest as it is now. */
const isNow = ({ data }: any) => data.name === "current";
const now = () =>
  `<span class="pt-state">${dot("on")}<span class="pt-strong">${say("Now", gettext("NOW"))}</span></span>`;

export const SNAPSHOTS: Plan = [
  [
    "Name",
    "name",
    320,
    (name, snapshot) => (isNow(snapshot) ? now() : named("ph:camera", name)),
  ],
  [
    "RAM",
    "vmstate",
    100,
    (kept, snapshot) => (isNow(snapshot) ? "" : yes(kept)),
  ],
  [
    "Date",
    "snaptime",
    190,
    (date, snapshot) => (isNow(snapshot) || !date ? "" : whenCell(date)),
  ],
  [
    "Description",
    "description",
    0,
    (words, snapshot) => {
      if (isNow(snapshot)) {
        return sub(say("You are here", gettext("You are here!")));
      }
      return words ? sub(words) : "";
    },
  ],
];
