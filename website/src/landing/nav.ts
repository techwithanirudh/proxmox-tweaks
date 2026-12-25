import type { Kind, Resource } from "./data";

/** A page and its name. The id is Proxmox's own itemId, so both looks open the same page. */
export type PageLink = [id: string, label: string];

export interface Tab {
  name: string;
  /** The page a plain tab opens. */
  id?: string;
  /** The pages behind a tab that is a menu. */
  pages?: PageLink[];
}

const FIREWALL: PageLink[] = [
  ["firewall", "Firewall"],
  ["firewall-options", "Firewall options"],
  ["firewall-aliases", "Aliases"],
  ["firewall-ipset", "IP sets"],
  ["firewall-fwlog", "Firewall log"],
  ["permissions", "Permissions"],
];

const DATACENTER: Tab[] = [
  { id: "summary", name: "Summary" },
  { id: "search", name: "Search" },
  { id: "storage", name: "Storage" },
  { id: "backup", name: "Backup" },
  {
    name: "Permissions",
    pages: [
      ["permissions", "Overview"],
      ["users", "Users"],
      ["apitokens", "API tokens"],
      ["tfa", "Two factor"],
      ["groups", "Groups"],
      ["pools", "Pools"],
      ["roles", "Roles"],
      ["domains", "Realms"],
    ],
  },
  {
    name: "Network",
    pages: [
      ["sdn", "SDN status"],
      ["sdnzone", "Zones"],
      ["sdnvnet", "VNets"],
      ["sdnoptions", "SDN options"],
      ["sdnmappings", "IPAM"],
      ["sdnfirewall", "VNet firewall"],
      ["sdnfabrics", "Fabrics"],
      ["sdnroutemaps", "Route maps"],
      ["sdnprefixlists", "Prefix lists"],
    ],
  },
  {
    name: "Firewall",
    pages: [
      ["firewall", "Rules"],
      ["firewall-options", "Options"],
      ["firewall-sg", "Security groups"],
      ["firewall-aliases", "Aliases"],
      ["firewall-ipset", "IP sets"],
    ],
  },
  {
    name: "Cluster",
    pages: [
      ["cluster", "Cluster"],
      ["ceph", "Ceph"],
      ["ha", "High availability"],
      ["ha-rules", "Affinity rules"],
      ["ha-fencing", "Fencing"],
      ["replication", "Replication"],
    ],
  },
  {
    name: "More",
    pages: [
      ["notes", "Notes"],
      ["options", "Options"],
      ["san", "SAN"],
      ["acme", "ACME"],
      ["metricservers", "Metric servers"],
      ["resources", "Resource mappings"],
      ["directories", "Directory mappings"],
      ["cputypes", "Custom CPU models"],
      ["notification-targets", "Notifications"],
      ["support", "Support"],
    ],
  },
];

/** A node's tabs, as the script groups them (src/scripts/shell/sections.ts). */
export const NODE_TABS: Tab[] = [
  { id: "summary", name: "Summary" },
  { id: "jsconsole", name: "Shell" },
  {
    name: "System",
    pages: [
      ["services", "Services"],
      ["network", "Network"],
      ["certificates", "Certificates"],
      ["dns", "DNS"],
      ["hosts", "Hosts"],
      ["options", "Options"],
      ["time", "Time"],
      ["syslog", "System log"],
      ["access-log", "Access log"],
    ],
  },
  {
    name: "Updates",
    pages: [
      ["apt", "Available updates"],
      ["aptrepositories", "Repositories"],
      ["apthistory", "History"],
    ],
  },
  {
    name: "Firewall",
    pages: [
      ["firewall", "Rules"],
      ["firewall-options", "Options"],
      ["firewall-fwlog", "Log"],
    ],
  },
  {
    name: "Disks",
    pages: [
      ["storage", "Overview"],
      ["lvm", "LVM"],
      ["lvmthin", "LVM-Thin"],
      ["directory", "Directory"],
      ["zfs", "ZFS"],
    ],
  },
  {
    name: "More",
    pages: [
      ["search", "Search"],
      ["notes", "Notes"],
      ["san", "SAN"],
      ["iscsi", "iSCSI"],
      ["nvme", "NVMe over fabrics"],
      ["ceph", "Ceph"],
      ["ceph-config", "Configuration"],
      ["ceph-monlist", "Monitor"],
      ["ceph-osdtree", "OSDs"],
      ["ceph-cephfspanel", "CephFS"],
      ["ceph-pools", "Pools"],
      ["ceph-log", "Ceph log"],
      ["replication", "Replication"],
      ["tasks", "Task history"],
      ["support", "Subscription"],
    ],
  },
];

const plain = (pages: PageLink[]): Tab[] =>
  pages.map(([id, name]) => ({ id, name }));

const GUEST_ENDS: PageLink[] = [
  ["options", "Options"],
  ["backup", "Backup"],
  ["snapshot", "Snapshots"],
];

const CONTAINER: Tab[] = [
  ...plain([
    ["summary", "Summary"],
    ["consolejs", "Console"],
    ["resources", "Resources"],
    ["network", "Network"],
    ["dns", "DNS"],
    ...GUEST_ENDS,
  ]),
  {
    name: "More",
    pages: [
      ["tasks", "Task history"],
      ["replication", "Replication"],
      ...FIREWALL,
    ],
  },
];

const MACHINE: Tab[] = [
  ...plain([
    ["summary", "Summary"],
    ["console", "Console"],
    ["hardware", "Hardware"],
    ["cloudinit", "Cloud-Init"],
    ...GUEST_ENDS,
  ]),
  {
    name: "More",
    pages: [
      ["tasks", "Task history"],
      ["monitor", "Monitor"],
      ["replication", "Replication"],
      ...FIREWALL,
    ],
  },
];

const VOLUMES: PageLink[] = [
  ["contentImages", "VM disks"],
  ["contentRootdir", "CT volumes"],
];

const DIRECTORY = plain([
  ["summary", "Summary"],
  ["contentBackup", "Backups"],
  ...VOLUMES,
  ["contentIso", "ISO images"],
  ["contentVztmpl", "CT templates"],
  ["contentSnippets", "Snippets"],
  ["contentImport", "Import"],
  ["permissions", "Permissions"],
]);

const BLOCK_STORAGE = plain([
  ["summary", "Summary"],
  ...VOLUMES,
  ["permissions", "Permissions"],
]);

const TABS: Record<Kind, Tab[]> = {
  lxc: CONTAINER,
  node: NODE_TABS,
  pool: plain([
    ["summary", "Summary"],
    ["members", "Members"],
    ["permissions", "Permissions"],
  ]),
  qemu: MACHINE,
  root: DATACENTER,
  sdn: plain([
    ["content", "Content"],
    ["permissions", "Permissions"],
    ["bridges", "Bridges"],
  ]),
  storage: BLOCK_STORAGE,
};

export const tabsOf = (item: Resource): Tab[] =>
  item.id === "local" ? DIRECTORY : TABS[item.kind];

export const pagesOf = (tab: Tab): PageLink[] =>
  tab.pages ?? (tab.id ? [[tab.id, tab.name]] : []);

/** The page to open on another resource: the same one when it has it, else its first. */
export function pageFor(item: Resource, wanted: string) {
  const ids = tabsOf(item)
    .flatMap(pagesOf)
    .map(([id]) => id);
  return ids.includes(wanted) ? wanted : (ids[0] ?? "summary");
}

export const pageName = (item: Resource, page: string) =>
  tabsOf(item)
    .flatMap(pagesOf)
    .find(([id]) => id === page)?.[1] ?? "";
