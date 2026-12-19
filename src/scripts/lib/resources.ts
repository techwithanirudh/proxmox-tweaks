import { dot, strip } from "./dom.ts";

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

/** These take the data of a record in Proxmox's list of nodes, guests and storages. */
export const isGuest = (d: any) => d.type === "qemu" || d.type === "lxc";

export const resourceIcon = (d: any) =>
  ICONS[d.type] ?? (d.id === "root" ? "ph:buildings" : "ph:folder-simple");

export const resourceName = (d: any, otherwise?: string): string =>
  isGuest(d)
    ? d.name || String(d.vmid)
    : d.storage ||
      d.sdn ||
      d.network ||
      (d.type === "node" && d.node) ||
      (otherwise ?? strip(d.text).replace(/ \(.*\)$/, ""));

const GUEST_TEXT = { off: "Stopped", on: "Running", warn: "Paused" };

const guestStatus = (d: any) => {
  if (d.template) {
    return;
  }
  if (d.status === "running") {
    return d.qmpstatus === "paused" ? "warn" : "on";
  }
  return d.status === "unknown" ? "warn" : "off";
};

/** The dot beside a name, with its meaning. Only nodes and guests have one. */
export const statusOf = (d: any) => {
  if (d.type === "node") {
    return d.status === "offline"
      ? { name: "error", text: "Offline" }
      : { name: "on", text: "Online" };
  }
  const name = isGuest(d) && guestStatus(d);
  return name ? { name, text: GUEST_TEXT[name] } : undefined;
};

export const statusDot = (d: any) => {
  const status = statusOf(d);
  return status ? dot(status.name, status.text) : "";
};
