import { attempt, strip } from "../lib/dom.ts";
import { say, sentence } from "../lib/wording.ts";
import { card } from "../tables/empty.ts";
import { tableOf } from "../tables/state.ts";
import { pageBar } from "./bar.ts";
import { dressErrors, waitingText } from "./text.ts";

const PAD = 24;

/** Pages whose parts go under each other, and the page scrolls. */
const STACKED = new Set([
  "pmxNotificationConfigView",
  "pveACMEClusterView",
  "pveCertificatesView",
  "pveClusterAdministration",
  "pveDcSAN",
  "pveHARulesView",
  "pveHAStatus",
  "pveNodeCephConfigCrush",
  "pveNodeCephFSPanel",
  "pveNodeCephMonMgr",
  "pveSDNOptions",
  "pveSDNStatus",
]);
/** These are plain panels, so we know them by their place in the menu. */
const STACKED_ROOT = new Set(["domains", "resources"]);
/** Pages with a list, and beside it what is selected in the list. */
const SIDE_BY_SIDE = new Set([
  "pveIPSet",
  "pveSDNFirewall",
  "pveSDNPrefixLists",
  "pveSDNVnet",
  "pveSDNZoneBridgePanel",
  "pveSDNZoneContentPanel",
  "pveSecurityGroups",
]);

const TITLES: Record<string, string> = {
  mgr: "Managers",
  mon: "Monitors",
  pmxACMEAccounts: "ACME accounts",
  pveAuthView: "Realms",
  pveCertView: "Certificates",
  pveFirewallRules: "Rules",
  pveHAStatusView: "Status",
  pveIPSetGrid: "Entries",
  pveIPSetList: "IP sets",
  pveSDNPrefixListEntriesView: "Entries",
  pveSDNPrefixListView: "Prefix lists",
  pveSDNStatusView: "SDN status",
  pveSDNZoneBridgeView: "Bridges",
  pveSecurityGroupList: "Security groups",
};

const titleOf = (part: any) => {
  const stock = strip(part.title);
  const ours = TITLES[part.xtype] ?? TITLES[part.type];
  return ours ? say(ours, stock || ours) : sentence(stock);
};

const hasToolbar = (panel: any) =>
  panel.getDockedItems?.('toolbar[dock="top"]').length > 0;

/** Puts the parts under each other. The scrollbar takes its room from the right padding. */
function stack(page: any) {
  page.setMargin(0);
  if (page.layout?.isLayout) {
    page.layout.setOwner(null);
  }
  page.layout = null;
  page.setLayout(
    Ext.create("Ext.layout.container.VBox", {
      align: "stretch",
      padding: `0 ${PAD} 8 ${PAD}`,
    })
  );
  page.setScrollable("y");
  page.on("afterlayout", () => {
    const { padding } = page.layout;
    const body = (page.body ?? page.el).dom;
    const right = PAD - (body.offsetWidth - body.clientWidth);
    if (padding.right !== right) {
      padding.right = right;
      padding.width = padding.left + right;
      requestAnimationFrame(() => {
        if (!page.destroyed) {
          page.updateLayout();
        }
      });
    }
  });
}

function dressTabPart(tabs: any) {
  tabs.addCls("pt-part-tabs");
  tabs.padding = `${PAD} 0 0 0`;
  tabs.on("afterrender", () =>
    tabs.el.insertHtml(
      "beforeEnd",
      card([
        "ph:shield",
        say("No VNet selected", "VNet"),
        say("Select a VNet to see its rules."),
      ])
    )
  );
  tabs.items.each((tab: any) => {
    if (hasToolbar(tab)) {
      attempt("part bar", () => pageBar(tab, sentence(strip(tab.title))));
    }
  });
}

function dressTextPart(part: any) {
  part.addCls("pt-part-text");
  dressErrors(part);
  part.bodyPadding = "16 20";
  if (!part.items.getCount()) {
    part.addCls("pt-code");
    part.html = waitingText;
  }
}

function dressPart(part: any, stacked: boolean, pageName: string) {
  const isList = part.region === "west";
  const name = titleOf(part) || pageName;
  part.split = false;
  part.collapsible = false;
  if (stacked) {
    part.region = undefined;
    part.flex = undefined;
    part.height = undefined;
    part.addCls("pt-auto");
  } else if (isList) {
    part.setMargin(`0 ${PAD} 0 0`);
    if (!part.flex) {
      part.width = "40%";
    }
  }
  if (part.isXType("tabpanel")) {
    dressTabPart(part);
    return;
  }
  const stockTitle = part.title;
  part.getTitle = () => stockTitle; // Ceph's "Create" dialog is named after it
  part.title = null;
  part.header = false;
  part.addCls("pt-part");
  if (part.isXType("tablepanel")) {
    const table = tableOf(part);
    table.detail = !stacked && !isList;
    if (!stacked && !table.planned) {
      part.forceFit = true;
      part.headerCt.forceFit = true;
    }
  } else {
    dressTextPart(part);
  }
  attempt("part bar", () => pageBar(part, name));
}

/** Pages made of several panels. Returns whether this is one. */
export function dressParts(page: any, type: string, name: string) {
  const stacked =
    STACKED.has(page.xtype) ||
    (type === "root" && STACKED_ROOT.has(page.itemId));
  if (!stacked && !SIDE_BY_SIDE.has(page.xtype)) {
    return false;
  }
  if (stacked) {
    page.addCls("pt-stack");
    stack(page);
  }
  for (const part of [...page.items.items]) {
    if (part.isXType("splitter")) {
      if (stacked) {
        page.remove(part);
      } else {
        part.hide();
      }
    } else if (part.isPanel) {
      dressPart(part, stacked, name);
    }
  }
  return true;
}
