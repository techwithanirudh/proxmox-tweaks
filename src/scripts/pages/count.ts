import { whenRendered } from "../lib/dom.ts";

/** These have the number of rows beside their title. */
const COUNTED = new Set([
  "pmxDiskList",
  "proxmoxNodeAPT",
  "proxmoxNodeAPTHistory",
  "proxmoxNodeNetworkView",
  "pveBackupView",
  "pveDcBackupView",
  "pveFirewallRules",
  "pveGuestSnapshotTree",
  "pveResourceGrid",
  "pveStorageBackupView",
  "pveStorageImageView",
  "pveStorageView",
  "pveUserView",
]);

function countRows(host: any, grid: any) {
  const store = grid.getStore();
  if (host.xtype === "pmxDiskList") {
    return grid.getRootNode().childNodes.length;
  }
  return grid.isXType("treepanel")
    ? store
        .getRange()
        .filter((row: any) => row.data.name !== "current" && !row.isRoot())
        .length
    : store.getCount();
}

function showCount(host: any, title: any) {
  const grid = host.isXType("tablepanel") ? host : host.down("tablepanel");
  const el = title.el.dom.querySelector("span");
  const count = () => {
    if (!grid.destroyed) {
      const rows = countRows(host, grid);
      const known = rows || grid.getStore().isLoaded?.();
      el.textContent = known ? String(rows) : "";
    }
  };
  grid.getStore().on({ datachanged: count, load: count, refresh: count });
  grid.on("viewready", count);
  count();
}

/** Keeps the number of rows beside the page's title. */
export function countBeside(host: any, title: any) {
  if (COUNTED.has(host.xtype)) {
    whenRendered(title, () => showCount(host, title));
  }
}
