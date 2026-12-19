import { attempt, block, esc } from "../lib/dom.ts";
import { isCheckbox } from "../lib/ext.ts";
import { english } from "../lib/wording.ts";
import {
  dressCombo,
  dressItems,
  findControls,
  hide,
  isAdd,
  isConsole,
  isRemove,
  isSpacer,
} from "./controls.ts";
import type { Controls } from "./controls.ts";
import { countBeside } from "./count.ts";
import { moreButton } from "./more.ts";
import type { Hidden } from "./more.ts";
import { dressSecondRow, makeRoom } from "./second-row.ts";

/**
 * What stays in a page's bar, from left to right, by Proxmox's own names. The rest goes in the menu
 * beside the title. "@search" is the filter and "@field" a list to choose from.
 */
const BARS: Record<string, string[]> = {
  "PVE.qemu.HardwareView": ["Disk Action", "Edit", "Remove", "Add"],
  pmxDiskList: [
    "Reload",
    "Show S.M.A.R.T. values",
    "Initialize Disk with GPT",
    "Wipe Disk",
  ],
  proxmoxNodeAPT: ["Changelog", "Refresh", "Upgrade"],
  proxmoxNodeAPTRepositoriesGrid: ["Reload", "Add"],
  proxmoxNodeNetworkView: [
    "Revert",
    "Edit",
    "Remove",
    "Create",
    "Apply Configuration",
  ],
  pveBackupView: ["@field", "Restore", "Edit Notes", "Remove", "Backup now"],
  pveDcBackupView: ["Run now", "Edit", "Remove", "Add"],
  pveFirewallRules: ["Copy", "Edit", "Remove", "Insert: Security Group", "Add"],
  pveGuestSnapshotTree: ["Edit", "Rollback", "Remove", "Take Snapshot"],
  pveNodeCephMDSList: ["Start", "Stop", "Restart", "Destroy", "Create"],
  pveNodeCephOsdTree: ["Details", "Start", "Stop", "Restart", "Create: OSD"],
  pveNodeCephServiceList: ["Start", "Stop", "Restart", "Destroy", "Create"],
  pveReplicaView: ["Schedule now", "Log", "Add"],
  pveResourceGrid: ["@search"],
  pveStorageBackupView: ["@search", "Restore", "Edit Notes", "Remove"],
  pveStorageImageView: ["@search", "Remove"],
  pveStorageView: ["Edit", "Remove", "Add"],
  pveUserView: ["Password", "Edit", "Remove", "Add"],
};

/** Where a control goes when the page has no list of its own, or doesn't name it. */
function usualRank(item: any, name: string) {
  if (!item.isButton) {
    return 20;
  }
  if (isAdd(name)) {
    return 42;
  }
  if (isRemove(item)) {
    return 41;
  }
  return name === "Revert" ? 29 : 30;
}

/** Which controls stay in the bar, and their order. */
function planBar(xtype: string, { combo, filter, names }: Controls) {
  // In another language the names only help when Proxmox didn't translate them.
  const all = new Set(names.values());
  const wanted = BARS[xtype];
  const usable =
    english() || wanted?.every((entry) => entry[0] === "@" || all.has(entry));
  const plan = usable ? wanted : undefined;
  const nameOf = (item: any) => names.get(item) ?? "";

  const stays = (item: any) => {
    if (!plan || item === combo) {
      return true;
    }
    if (item === filter) {
      return plan.includes("@search");
    }
    return !(item.isButton || isCheckbox(item)) || plan.includes(nameOf(item));
  };
  const rank = (item: any) => {
    if (item === filter) {
      return -2;
    }
    if (item === combo) {
      return -1;
    }
    const at = plan?.indexOf(nameOf(item)) ?? -1;
    return at === -1 ? usualRank(item, nameOf(item)) : at;
  };
  if (combo && plan?.includes("@field")) {
    dressCombo(combo);
  }
  return { rank, stays };
}

function divide(items: any[], stays: (item: any) => boolean) {
  const shown: any[] = [];
  const hidden: Hidden[] = [];
  let apart = false;
  for (const item of items.filter((c) => !c.hasCls("pt-gone"))) {
    if (isSpacer(item)) {
      hide(item);
      apart = hidden.length > 0;
    } else if (stays(item)) {
      shown.push(item);
    } else {
      hide(item);
      hidden.push({ apart, item });
      apart = false;
    }
  }
  return { hidden, shown };
}

/** Turns a page's first toolbar into our bar with the title, the filter and the main buttons. */
export function pageBar(host: any, name: string) {
  const toolbars = host.getDockedItems('toolbar[dock="top"]');
  const toolbar =
    toolbars[0] ??
    host.addDocked({ dock: "top", items: [], xtype: "toolbar" })[0];
  for (const other of toolbars.slice(1)) {
    attempt("second row", () => dressSecondRow(other));
  }
  makeRoom(host, toolbar);

  const items: any[] = [...toolbar.items.items];
  const controls = findControls(items);
  dressItems(host, items, controls);
  const { rank, stays } = planBar(host.xtype, controls);
  const { hidden, shown } = divide(items, stays);
  shown.sort((a, b) => rank(a) - rank(b));

  const title = block("pt-page-title", `<h2>${esc(name)}<span></span></h2>`);
  const front = [title];
  const consoles = controls.buttons.filter(
    (button) => isConsole(button) && button.menu
  );
  if (hidden.length || consoles.length) {
    front.push(moreButton(hidden, consoles));
  }
  toolbar.addCls("pt-pagebar");
  toolbar.setHeight(72);
  toolbar.minHeight = 0;
  toolbar.insert(0, front);
  for (const [i, item] of shown.entries()) {
    toolbar.move(item, front.length + i);
  }
  countBeside(host, title);
}
