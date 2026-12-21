import { dot, strip } from "./dom.ts";

/** A row of the cluster resource store: a guest, node, storage, pool or folder. */
export interface Resource {
  cpu: number;
  disk: number;
  hastate?: string;
  id: string;
  lock?: string;
  maxcpu: number;
  maxdisk: number;
  maxmem: number;
  mem: number;
  name?: string;
  network?: string;
  node?: string;
  qmpstatus?: string;
  sdn?: string;
  shared?: number;
  status?: string;
  storage?: string;
  tags?: string;
  template?: number;
  text?: string;
  type: string;
  uptime: number;
  vmid?: number;
}

const ICONS: Record<string, string> = {
  lxc: "ph:cube",
  network: "ph:tree-structure",
  node: "ph:hard-drives",
  pool: "ph:tag",
  qemu: "ph:desktop",
  sdn: "ph:tree-structure",
  storage: "ph:database",
  tag: "ph:tag",
};

export const isGuest = (d: Resource) => d.type === "qemu" || d.type === "lxc";

export const resourceIcon = (d: Resource) =>
  ICONS[d.type] ?? (d.id === "root" ? "ph:buildings" : "ph:folder-simple");

export const resourceName = (d: Resource, otherwise?: string): string =>
  isGuest(d)
    ? d.name || String(d.vmid)
    : d.storage ||
      d.sdn ||
      d.network ||
      (d.type === "node" && d.node) ||
      (otherwise ?? strip(d.text).replace(/ \(.*\)$/, ""));

const GUEST_TEXT = { off: "Stopped", on: "Running", warn: "Paused" };

const guestStatus = (d: Resource) => {
  if (d.template) {
    return;
  }
  if (d.status === "running") {
    return d.qmpstatus === "paused" ? "warn" : "on";
  }
  return d.status === "unknown" ? "warn" : "off";
};

export const statusOf = (d: Resource) => {
  if (d.type === "node") {
    return d.status === "offline"
      ? { name: "error", text: "Offline" }
      : { name: "on", text: "Online" };
  }
  const name = isGuest(d) && guestStatus(d);
  return name ? { name, text: GUEST_TEXT[name] } : undefined;
};

export const statusDot = (d: Resource) => {
  const status = statusOf(d);
  return status ? dot(status.name, status.text) : "";
};
