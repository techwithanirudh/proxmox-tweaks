/** Sample data for the live demo: one node, pt-test, with a few guests and storages. */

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
  /** For a guest the visitor made: the recorded guest it is modeled on. */
  like?: string;
  made?: Made;
}

/** What the visitor chose for a new guest. Memory is in MiB and the disk in GiB. */
export interface Made {
  memory: number;
  disk: number;
  cores: number;
  address?: string;
  pool?: string;
}

export const TAG_COLORS: Record<string, string> = {
  edge: "#c2f082",
  prod: "#7bd569",
  staging: "#5b5bb5",
};

export const ROOT: Resource = {
  id: "root",
  kind: "root",
  name: "Datacenter",
};

export const RESOURCES: Resource[] = [
  { id: "prod", kind: "pool", name: "prod" },
  {
    id: "100",
    kind: "lxc",
    name: "web",
    running: true,
    tags: ["edge", "prod"],
    vmid: 100,
  },
  {
    id: "101",
    kind: "lxc",
    name: "db",
    running: true,
    tags: ["edge", "prod", "staging"],
    vmid: 101,
  },
  { id: "102", kind: "lxc", name: "made-here", running: true, vmid: 102 },
  { id: "200", kind: "qemu", name: "builder", running: false, vmid: 200 },
  { id: "pt-test", kind: "node", name: "pt-test", running: true },
  { id: "tank", kind: "storage", name: "tank", usage: "0%" },
  { id: "labthin", kind: "storage", name: "labthin" },
  { id: "local", kind: "storage", name: "local", usage: "49%" },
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

const AFTER_GUESTS = ["lab", "localnetwork", "labthin", "local", "tank"];

/** What the tree shows under pt-test: guests by number, then networks and storages. */
export const treeOf = (resources: Resource[]) => [
  ...resources
    .filter((item) => item.vmid)
    .toSorted((a, b) => (a.vmid ?? 0) - (b.vmid ?? 0)),
  ...AFTER_GUESTS.flatMap((id) => resources.filter((item) => item.id === id)),
];

export const byId = (id: string) =>
  RESOURCES.find((item) => item.id === id) ?? ROOT;

export interface Stat {
  label: string;
  value: number;
  detail: string;
}

export const NODE_STATS: Stat[] = [
  { detail: "of 2 CPUs", label: "CPU", value: 13.51 },
  { detail: "1.59 of 1.92 GiB", label: "Memory", value: 82.93 },
  { detail: "4.73 of 9.64 GiB", label: "Root disk", value: 49.03 },
];

export const NODE_DETAILS: [string, string][] = [
  ["CPU(s)", "2 x AMD Ryzen 7 PRO 8700G w/ Radeon 780M Graphics (1 Socket)"],
  ["Kernel version", "Linux 7.0.14-35-pve (2026-12-14T19:49Z)"],
  ["Manager version", "pve-manager/9.3.1/4cbab754a7da645d"],
  ["Boot mode", "Legacy BIOS"],
];

/** Seconds the node has been up when the page loads: 18:56:04. */
export const UPTIME = 18 * 3600 + 56 * 60 + 4;

export const formatUptime = (seconds: number) =>
  [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");

export type Task = [start: string, end: string, text: string];

export const TASKS: Task[] = [
  ["Dec 22 11:12:12", "Dec 22 11:12:16", "VM/CT 102 - Console"],
  ["Dec 22 11:09:43", "Dec 22 11:09:43", "VM/CT 102 - Console"],
  ["Dec 22 11:06:21", "Dec 22 11:06:21", "Shell"],
  ["Dec 22 11:01:13", "Dec 22 11:01:13", "Shell"],
  ["Dec 22 10:58:02", "Dec 22 10:58:04", "CT 101 - Start"],
  ["Dec 22 10:57:55", "Dec 22 10:57:57", "CT 100 - Start"],
  ["Dec 22 03:00:02", "Dec 22 03:00:41", "VM/CT 100 - Backup"],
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

/** Clock labels for the last hour, ending at 11:59. */
export const minuteLabel = (i: number) => `11:${String(i).padStart(2, "0")}`;

export const LOG_LINES: [string, string, string][] = [
  [
    "Dec 22 11:41:57",
    "pvedaemon[970]",
    "<root@pam> successful auth for user 'root@pam'",
  ],
  ["Dec 22 11:43:06", "pveproxy[34805]", "worker 243189 started"],
  ["Dec 22 11:43:06", "pveproxy[34805]", "worker 241871 finished"],
  [
    "Dec 22 11:44:20",
    "systemd[1]",
    "Started user@0.service - User Manager for UID 0.",
  ],
  [
    "Dec 22 11:44:20",
    "systemd[1]",
    "Started session-47.scope - Session 47 of User root.",
  ],
  [
    "Dec 22 11:45:01",
    "CRON[248901]",
    "pam_unix(cron:session): session opened for user root(uid=0)",
  ],
  [
    "Dec 22 11:45:19",
    "systemd[1]",
    "Started systemd-timedated.service - Time & Date Service.",
  ],
  [
    "Dec 22 11:45:49",
    "systemd[1]",
    "systemd-timedated.service: Deactivated successfully.",
  ],
  ["Dec 22 11:47:31", "pveproxy[34805]", "worker 247096 started"],
  ["Dec 22 11:47:43", "pveproxy[34805]", "worker 247513 started"],
  ["Dec 22 11:48:09", "pveproxy[34805]", "worker 248122 started"],
  ["Dec 22 11:48:14", "pvedaemon[970]", "worker 248230 started"],
  ["Dec 22 11:50:00", "pvestatd[948]", "status update time (5.112 seconds)"],
  ["Dec 22 11:51:08", "pveproxy[34805]", "worker 252193 started"],
  ["Dec 22 11:51:16", "pveproxy[34805]", "worker 252348 started"],
  ["Dec 22 11:52:06", "pveproxy[34805]", "worker 253316 started"],
  ["Dec 22 11:52:14", "pvedaemon[970]", "worker 253506 started"],
  [
    "Dec 22 11:55:01",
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
