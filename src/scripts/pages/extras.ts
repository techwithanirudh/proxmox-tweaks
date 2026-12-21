import { bone } from "../lib/blocks.ts";
import { strip } from "../lib/dom.ts";
import { wrap } from "../lib/ext.ts";
import type { Resource } from "../lib/resources.ts";
import { clearSkeleton, textSkeleton } from "../lib/skeleton.ts";
import { say } from "../lib/wording.ts";
import { dressHistory } from "./apt-history.ts";
import { removeBanner, showBanner } from "./banner.ts";
import { dressErrors, waitingText } from "./text.ts";

function listed(names: string[]) {
  if (names.length < 2) {
    return names[0];
  }
  return names.length > 3
    ? `${names.slice(0, 3).join(", ")} and ${names.length - 3} more`
    : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

/** Proxmox says the node is alone before it knows. */
function clusterInfo(page: Ext.panel.Panel) {
  const info = page.items.first();
  const alone = info.items.last();
  const words = alone.value;
  alone.htmlEncode = false;
  alone.setValue(bone(176));
  const known = () => {
    alone.htmlEncode = true;
    alone.setValue(words);
  };
  info.store.on("load", known, null, { single: true });
}

function warnOfMissingBackups(page: Ext.panel.Panel, guests: Resource[]) {
  if (!guests.length) {
    removeBanner(page);
    return;
  }
  const one = guests.length === 1;
  const names = guests.map(({ name, vmid }) => name || String(vmid));
  showBanner(
    page,
    `${guests.length} ${one ? "guest has" : "guests have"} no backup job`,
    `${listed(names)} ${one ? "is" : "are"} not covered by any schedule.`
  );
}

function backupJobs(page: Ext.panel.Panel) {
  page.mon(
    Ext.Ajax,
    "requestcomplete",
    (
      _: unknown,
      { responseText }: XMLHttpRequest,
      { url }: { url: string }
    ) => {
      if (url.endsWith("/cluster/backup-info/not-backed-up")) {
        warnOfMissingBackups(page, JSON.parse(responseText).data);
      }
    }
  );
}

function showChanges(diff: string) {
  Ext.create("Ext.window.Window", {
    bodyPadding: "2 18 18 18",
    buttons: [
      {
        handler: (button: Ext.button.Button) => button.up("window").close(),
        text: gettext("Close"),
      },
    ],
    html: `<div class="pt-pre">${diff}</div>`,
    maxHeight: 600,
    modal: true,
    scrollable: true,
    title: "Pending changes",
    width: 672,
  }).show();
}

function changedInterfaces(diff: string) {
  const text = Ext.htmlDecode(diff);
  const names = (sign: string) =>
    [...text.matchAll(new RegExp(`^\\${sign}iface (\\S+)`, "gm"))].map(
      ([, name]) => name
    );
  const plus = new Set(names("+"));
  const minus = new Set(names("-"));
  return {
    added: [...plus].filter((name) => !minus.has(name)),
    removed: [...minus].filter((name) => !plus.has(name)),
  };
}

function changesNote(added: string[], removed: string[]) {
  const names = added.length ? added : removed;
  if (!names.length) {
    return "Apply the configuration to use them.";
  }
  const one = names.length === 1;
  const what = `${listed(names)} ${one ? "was" : "were"}`;
  return added.length
    ? `${what} added. Apply the configuration to bring ${one ? "it" : "them"} up.`
    : `${what} removed. Apply the configuration to finish.`;
}

function networkChanges(page: Ext.panel.Panel) {
  const panel = page.down("#changes");
  const grid = page.down("tablepanel");
  if (!panel) {
    return;
  }
  let diff = "";
  wrap(panel, "update", (stock, html, ...rest) => {
    diff = html;
    return stock(html, ...rest);
  });
  panel.setHidden = (hidden: boolean) => {
    if (hidden) {
      grid.ptNew = null;
      removeBanner(page);
      return;
    }
    const { added, removed } = changedInterfaces(diff);
    grid.ptNew = new Set(added);
    grid.getView().refresh();
    showBanner(page, "Changes not applied yet", changesNote(added, removed), {
      label: "View changes",
      run: () => showChanges(diff),
    });
  };
}

/** A problem the repository check reports. */
interface Problem {
  message: string;
  status: string;
}

function repositoryWarnings(page: Ext.panel.Panel) {
  const errors = page.down("proxmoxNodeAPTRepositoriesErrors");
  if (!errors) {
    return;
  }
  errors.ownerCt?.hide();
  page.setScrollable(false);
  page.addCls("pt-clip");
  const show = () => {
    const bad = errors
      .getStore()
      .getRange()
      .map(({ data }) => data)
      .filter(({ status }: Problem) => !/good|ok/i.test(status));
    const worst =
      bad.find(({ status }: Problem) => /critical/.test(status)) ?? bad[0];
    if (!worst) {
      removeBanner(page);
    } else if (/no-subscription/.test(strip(worst.message))) {
      showBanner(
        page,
        "Non production-ready repository enabled",
        "pve-no-subscription is fine for a home lab. Production nodes should use pve-enterprise."
      );
    } else {
      showBanner(page, "Check your repositories", strip(worst.message));
    }
  };
  const watch = () => {
    errors.getStore().on({ datachanged: show, load: show });
    show();
  };
  errors.on("reconfigure", watch); // Proxmox binds the real store later
  watch();
}

function monitor(page: Ext.panel.Panel) {
  page.addCls("pt-monitor");
  const command = page.down("[name=cmd]");
  if (command) {
    command.height = 44;
    command.margin = 0;
    command.emptyText = say("Type a command, such as info status");
  }
}

function hosts(page: Proxmox.node.HostsView) {
  page.on("afterrender", () => textSkeleton(page.body.dom));
  page.store.on("load", () => clearSkeleton(page.body.dom));
}

function poolSummary(page: Ext.panel.Panel) {
  page.setScrollable(false);
  page.setBodyStyle({ overflow: "visible", padding: 0 });
  page.items.each((part: Ext.panel.Panel) => {
    part.width = undefined;
    part.header = false;
    part.title = null;
    part.addCls("pt-part");
    part.setStyle({ padding: 0 });
  });
}

function textPage(page: Ext.panel.Panel) {
  page.addCls("pt-text-page");
  dressErrors(page);
  page.bodyPadding = "16 20";
  page.html = waitingText;
}

function notes(page: Proxmox.panel.NotesView) {
  textPage(page);
  const none = `<p class="pt-sub">${say("No notes yet.", gettext("None"))}</p>`;
  wrap(page, "setNotes", (stock, text) =>
    text?.trim() ? stock(text) : page.update(none)
  );
}

type Dress = (page: Ext.panel.Panel) => void;

// Each function takes the class its xtype names.
export const BEFORE = {
  pmxNotesView: notes,
  proxmoxNodeAPTHistory: dressHistory,
  proxmoxNodeHostsView: hosts,
  pveDcSupport: textPage,
  pvePoolSummary: poolSummary,
  pveQemuMonitor: monitor,
} as unknown as Record<string, Dress>;
export const AFTER: Record<string, Dress> = {
  proxmoxNodeAPTRepositories: repositoryWarnings,
  proxmoxNodeNetworkView: networkChanges,
  pveClusterAdministration: clusterInfo,
  pveDcBackupView: backupJobs,
};
