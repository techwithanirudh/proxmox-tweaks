import type { Plan } from "../plan.ts";
import { DAEMONS, OSDS, POOLS } from "./ceph.ts";
import {
  BACKUP_JOBS,
  FIREWALL_RULES,
  REALM,
  RECENT_TASKS,
  STORAGES,
  TOKENS,
  USERS,
} from "./datacenter.ts";
import {
  BACKUPS,
  CONTAINER_NETWORK,
  DISK_IMAGES,
  RESOURCES,
  SNAPSHOTS,
} from "./guests.ts";
import {
  APT_PACKAGES,
  APT_RUNS,
  CERTIFICATES,
  DISKS,
  INTERFACES,
  REPOSITORIES,
  SERVICES,
  TASKS,
  UPDATES,
} from "./node.ts";

/** By the table's xtype. */
const PLANS: Record<string, Plan> = {
  pmxDiskList: DISKS,
  proxmoxNodeAPT: UPDATES,
  proxmoxNodeAPTRepositoriesGrid: REPOSITORIES,
  proxmoxNodeNetworkView: INTERFACES,
  proxmoxNodeServiceView: SERVICES,
  proxmoxNodeTasks: TASKS,
  pveAuthView: REALM,
  pveBackupView: BACKUPS,
  pveCertView: CERTIFICATES,
  pveClusterTasks: RECENT_TASKS,
  pveDcBackupView: BACKUP_JOBS,
  pveFirewallRules: FIREWALL_RULES,
  pveGuestSnapshotTree: SNAPSHOTS,
  pveLxcNetworkView: CONTAINER_NETWORK,
  pveNodeCephMDSList: DAEMONS,
  pveNodeCephOsdTree: OSDS,
  pveNodeCephPoolList: POOLS,
  pveNodeCephServiceList: DAEMONS,
  pvePoolMembers: RESOURCES,
  pveResourceGrid: RESOURCES,
  pveStorageBackupView: BACKUPS,
  pveStorageImageView: DISK_IMAGES,
  pveStorageView: STORAGES,
  pveTokenView: TOKENS,
  pveUserView: USERS,
};

/** Some tables are plain grids inside a page, so we know them by what they hold. */
export function planFor(grid: any): Plan | undefined {
  const has = (field: string) =>
    Ext.Array.from<any>(grid.columns).some((c) => c.dataIndex === field);
  if (PLANS[grid.xtype]) {
    return PLANS[grid.xtype];
  }
  if (grid.stateId === "grid-apt-history") {
    return APT_RUNS;
  }
  if (grid.itemId === "packages" && has("automatic")) {
    return APT_PACKAGES;
  }
  return has("bridge_vlan_aware") ? INTERFACES : undefined;
}
