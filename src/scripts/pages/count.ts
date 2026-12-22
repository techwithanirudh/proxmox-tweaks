import { whenRendered } from "../lib/dom.ts";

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

function countRows(host: Ext.Component, grid: Ext.panel.Table) {
  const store = grid.getStore();
  if (host.xtype === "pmxDiskList") {
    return (grid as Ext.tree.Panel).getRootNode().childNodes.length;
  }
  return grid.isXType("treepanel")
    ? store
        .getRange<Ext.data.TreeModel>()
        .filter((row) => row.data.name !== "current" && !row.isRoot()).length
    : store.getCount();
}

function showCount(host: Ext.panel.Panel, title: Ext.Component) {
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

export function countBeside(host: Ext.panel.Panel, title: Ext.Component) {
  if (COUNTED.has(host.xtype)) {
    whenRendered(title, () => showCount(host, title));
  }
}
