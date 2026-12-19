import { installDialogs } from "./dialogs/dialogs.ts";
import { installSettings } from "./dialogs/settings.ts";
import { attempt, q } from "./lib/dom.ts";
import { wrap } from "./lib/ext.ts";
import { asking, installLoading } from "./lib/loading.ts";
import { installHistory } from "./pages/apt-history.ts";
import { dressPage } from "./pages/pages.ts";
import { installLogin } from "./shell/login.ts";
import { installMenus } from "./shell/menu.ts";
import { mountTabs } from "./shell/page-tabs.ts";
import { installSearch } from "./shell/search.ts";
import { mountShell } from "./shell/shell.ts";
import { installTabs } from "./shell/slider.ts";
import { installTips } from "./shell/tips.ts";
import { installSummary } from "./summary/summary.ts";
import { installTables } from "./tables/tables.ts";
import { installTagColors } from "./tags/colors.ts";
import { installTags } from "./tags/editor.ts";

/**
 * Changes to Ext's and Proxmox's classes, before any of them is used. Each can fail alone. The order
 * matters where two change the same method: the later one runs around the earlier one.
 */
const PATCHES: [name: string, install: () => void][] = [
  ["loading", installLoading],
  ["tables", installTables],
  ["dialogs", installDialogs],
  ["tag colors", installTagColors],
  ["history", installHistory],
  ["tabs", installTabs],
  ["menus", installMenus],
  ["summary", installSummary],
  ["tags", installTags],
  ["tooltips", installTips],
  ["search", installSearch],
  ["settings", installSettings],
  ["login", installLogin],
];

function waitFor<T>(
  test: () => T | undefined,
  then: (found: T) => void,
  tries = 600
) {
  const found = test();
  if (found) {
    then(found);
  } else if (tries) {
    setTimeout(() => waitFor(test, then, tries - 1), 50);
  }
}

/** Proxmox had already opened a page, so open it again with our tabs around it. */
function reselect(tree: PVE.tree.ResourceTree) {
  const selection: any = tree.getSelectionModel();
  const [selected] = tree.getSelection();
  if (selected) {
    tree.suspendEvent("selectionchange");
    selection.deselectAll(true);
    tree.resumeEvent("selectionchange");
    selection.select(selected);
  }
}

/** Shows the page once its first answers are in, or after a moment. */
function reveal(content: Ext.container.Container, show: () => void) {
  const began = performance.now();
  let since: number | undefined;
  const check = () => {
    const now = performance.now();
    if (content.items.getCount()) {
      since ??= now;
    }
    const ready = since
      ? !asking(since) || now - since > 800
      : now - began > 2500;
    if (ready) {
      requestAnimationFrame(() => requestAnimationFrame(show));
    } else {
      setTimeout(check, 16);
    }
  };
  check();
}

const workspace = () =>
  q("pveStdWorkspace")[0] ??
  q("viewport").find((view) => view.down("pveResourceTree"));

/** Patches Proxmox, waits for someone to be signed in, then takes over the frame. */
export function restyle(show: () => void) {
  // Ext leaves this on for good, and it puts Ext's own focus colours on everything you click.
  Ext.onReady(() => Ext.getBody().removeCls("x-keyboard-mode"));
  for (const [name, install] of PATCHES) {
    attempt(name, install);
  }
  wrap(PVE.panel.Config, "onAdd", function (stock, page, ...rest) {
    if (!page.isDocked) {
      attempt("page", () => dressPage(this, page));
    }
    return stock(page, ...rest);
  });
  waitFor(workspace, (ws) => {
    const content = ws.down("#content");
    const late = content.items.getCount() > 0;
    const tree = attempt("shell", () => mountShell(ws));
    if (!tree) {
      show();
      return;
    }
    content.on("add", (_: unknown, panel: any) => {
      if (panel.down?.("treelist#menu")) {
        attempt("tabs", () => mountTabs(panel));
      }
    });
    if (late) {
      reselect(tree);
    }
    reveal(content, show);
  });
}
