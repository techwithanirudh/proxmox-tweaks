/** A named tab takes the listed pages together with the pages Proxmox puts under them. */
type Tab = string | [name: string, ...pages: string[]];

export const TABS: Record<string, Tab[]> = {
  root: [
    "summary",
    "search",
    "storage",
    "backup",
    ["Permissions", "permissions"],
    ["Network", "sdn"],
    ["Firewall", "firewall"],
    ["Cluster", "cluster", "ceph", "ha", "replication"],
  ],
  node: [
    "summary",
    "jsconsole",
    ["System", "services"],
    ["Updates", "apt"],
    ["Firewall", "firewall"],
    ["Disks", "storage"],
  ],
  qemu: [
    "summary",
    "console",
    "hardware",
    "cloudinit",
    "options",
    "backup",
    "snapshot",
  ],
  lxc: [
    "summary",
    "consolejs",
    "resources",
    "network",
    "dns",
    "options",
    "backup",
    "snapshot",
  ],
};

const COMMON: Record<string, string> = {
  "firewall-sg": "Security groups",
  "firewall-aliases": "Aliases",
  "firewall-ipset": "IP sets",
};
const GUEST = {
  "firewall-options": "Firewall options",
  "firewall-fwlog": "Firewall log",
};
const LABELS: Record<string, Record<string, string>> = {
  root: {
    permissions: "Overview",
    sdn: "SDN status",
    sdnoptions: "SDN options",
    firewall: "Rules",
    ha: "High availability",
    metricservers: "Metric servers",
  },
  node: {
    "ceph-osdtree": "OSDs",
    "ceph-log": "Ceph log",
    services: "Services",
    apt: "Available updates",
    firewall: "Rules",
    storage: "Overview",
  },
  qemu: GUEST,
  lxc: GUEST,
};
/** Only for names that are not Proxmox's own. */
export const label = (type: string, id: string): string | undefined =>
  LABELS[type]?.[id] ?? COMMON[id];

const GUEST_TITLES = { backup: "Backups", firewall: "Firewall rules" };
const TITLES: Record<string, Record<string, string>> = {
  root: {
    search: "All resources",
    backup: "Backup jobs",
    permissions: "Permissions",
  },
  node: { storage: "Disks" },
  qemu: GUEST_TITLES,
  lxc: GUEST_TITLES,
};
export const title = (type: string, id: string) =>
  TITLES[type]?.[id] ?? label(type, id);
