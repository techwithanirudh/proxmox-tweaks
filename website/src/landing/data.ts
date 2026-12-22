/** Sample data for the live demo, matching the screenshots: one node, pt-test, with a few guests and storages. */

export type Kind =
  | "node"
  | "lxc"
  | "qemu"
  | "storage"
  | "sdn"
  | "pool"
  | "root";

export interface Resource {
  id: string;
  name: string;
  kind: Kind;
  vmid?: number;
  running?: boolean;
  tags?: string[];
  usage?: string;
}

export const TAG_COLORS: Record<string, string> = {
  backup: "#6a6ad6",
  prod: "#68d36b",
  web: "#c6ef8c",
};

export const RESOURCES: Resource[] = [
  { id: "prod", kind: "pool", name: "prod" },
  {
    id: "100",
    kind: "lxc",
    name: "web",
    running: true,
    tags: ["web", "prod"],
    vmid: 100,
  },
  {
    id: "101",
    kind: "lxc",
    name: "db",
    running: true,
    tags: ["web", "prod", "backup"],
    vmid: 101,
  },
  { id: "102", kind: "lxc", name: "made-here", running: false, vmid: 102 },
  { id: "200", kind: "qemu", name: "builder", running: true, vmid: 200 },
  { id: "pt-test", kind: "node", name: "pt-test", running: true },
  { id: "tank", kind: "storage", name: "tank", usage: "0%" },
  { id: "labthin", kind: "storage", name: "labthin", usage: "0%" },
  { id: "local", kind: "storage", name: "local", usage: "48%" },
  { id: "localnetwork", kind: "sdn", name: "localnetwork" },
  { id: "lab", kind: "sdn", name: "lab" },
];

export const TYPE_NAMES: Record<Kind, string> = {
  lxc: "Container",
  node: "Node",
  pool: "Pool",
  qemu: "VM",
  root: "Datacenter",
  sdn: "Network",
  storage: "Storage",
};

/** The tree under pt-test, in the order the screenshot shows. */
export const TREE_ORDER = [
  "100",
  "101",
  "102",
  "200",
  "lab",
  "localnetwork",
  "labthin",
  "local",
  "tank",
];

export const byId = (id: string) => RESOURCES.find((item) => item.id === id);

export interface Stat {
  label: string;
  value: number;
  detail: string;
}

export const NODE_STATS: Stat[] = [
  { detail: "of 2 CPUs", label: "CPU", value: 21.17 },
  { detail: "1.57 of 1.92 GiB", label: "Memory", value: 81.55 },
  { detail: "4.65 of 9.64 GiB", label: "Root disk", value: 48.2 },
];

export const NODE_DETAILS: [string, string][] = [
  ["CPU(s)", "2 x AMD Ryzen 7 PRO 8700G w/ Radeon 780M Graphics (1 Socket)"],
  ["Kernel version", "Linux 7.0.14-35-pve (2026-12-14T19:49Z)"],
  ["Manager version", "pve-manager/9.3.1/4cbab754a7da645d"],
  ["Boot mode", "Legacy BIOS"],
];

/** Seconds the node has been up when the page loads: 05:09:29. */
export const UPTIME = 5 * 3600 + 9 * 60 + 29;

export const formatUptime = (seconds: number) =>
  [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");

export const TASKS: [string, string, string][] = [
  ["Dec 19 01:08:12", "Dec 19 01:08:13", "VM/CT 100 - Console"],
  ["Dec 18 23:57:00", "Dec 18 23:57:01", "Shell"],
  ["Dec 18 23:56:55", "Dec 18 23:56:55", "VM/CT 100 - Console"],
  ["Dec 18 23:50:41", "Dec 18 23:50:42", "CT 101 - Start"],
  ["Dec 18 23:43:44", "Dec 18 23:43:45", "VM/CT 100 - Backup"],
  ["Dec 18 23:43:36", "Dec 18 23:43:36", "VM/CT 100 - Console"],
];

/** A small seeded random source, so the server and the browser draw the same charts. */
export function seeded(seed: number) {
  let state = (seed % 2_147_483_646) + 1;
  return () => {
    state = (state * 16_807) % 2_147_483_647;
    return (state - 1) / 2_147_483_646;
  };
}

/** One value a minute for an hour: noise around `base`, with a bump between `from` and `to`. */
export function series(
  seed: number,
  base: number,
  spread: number,
  bump: [from: number, to: number, height: number] = [0, 0, 0]
) {
  const random = seeded(seed);
  const [from, to, height] = bump;
  return Array.from({ length: 60 }, (_, i) => {
    const lift = i >= from && i < to ? height : 0;
    return Math.max(0, base + (random() - 0.5) * spread + lift);
  });
}

/** Clock labels for the last hour, ending at 02:59. */
export const minuteLabel = (i: number) => `02:${String(i).padStart(2, "0")}`;

export const LOG_LINES: [string, string, string][] = [
  [
    "Dec 19 02:41:57",
    "pvedaemon[970]",
    "<root@pam> successful auth for user 'root@pam'",
  ],
  ["Dec 19 02:43:06", "pveproxy[34805]", "worker 243189 started"],
  ["Dec 19 02:43:06", "pveproxy[34805]", "worker 241871 finished"],
  [
    "Dec 19 02:44:20",
    "systemd[1]",
    "Started user@0.service - User Manager for UID 0.",
  ],
  [
    "Dec 19 02:44:20",
    "systemd[1]",
    "Started session-47.scope - Session 47 of User root.",
  ],
  [
    "Dec 19 02:45:01",
    "CRON[248901]",
    "pam_unix(cron:session): session opened for user root(uid=0)",
  ],
  [
    "Dec 19 02:45:19",
    "systemd[1]",
    "Started systemd-timedated.service - Time & Date Service.",
  ],
  [
    "Dec 19 02:45:49",
    "systemd[1]",
    "systemd-timedated.service: Deactivated successfully.",
  ],
  ["Dec 19 02:47:31", "pveproxy[34805]", "worker 247096 started"],
  ["Dec 19 02:47:43", "pveproxy[34805]", "worker 247513 started"],
  ["Dec 19 02:48:09", "pveproxy[34805]", "worker 248122 started"],
  ["Dec 19 02:48:14", "pvedaemon[970]", "worker 248230 started"],
  ["Dec 19 02:50:00", "pvestatd[948]", "status update time (5.112 seconds)"],
  ["Dec 19 02:51:08", "pveproxy[34805]", "worker 252193 started"],
  ["Dec 19 02:51:16", "pveproxy[34805]", "worker 252348 started"],
  ["Dec 19 02:52:06", "pveproxy[34805]", "worker 253316 started"],
  ["Dec 19 02:52:14", "pvedaemon[970]", "worker 253506 started"],
  [
    "Dec 19 02:55:01",
    "CRON[255104]",
    "pam_unix(cron:session): session closed for user root",
  ],
];

/** Lines the live log adds while "Live" is on. */
export const LIVE_LINES: [string, string][] = [
  ["pveproxy[34805]", "worker {n} started"],
  ["pvedaemon[970]", "<root@pam> successful auth for user 'root@pam'"],
  ["pveproxy[34805]", "worker {n} finished"],
  ["pvestatd[948]", "status update time (4.98 seconds)"],
];
