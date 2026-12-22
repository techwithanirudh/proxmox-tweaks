import { state } from "../lib/cells.ts";
import { esc } from "../lib/dom.ts";
import { wrap } from "../lib/ext.ts";
import { say, sentence } from "../lib/wording.ts";

const interrupted = (running?: boolean) => {
  if (running) {
    return say("Running", gettext("Running"));
  }
  return running === false
    ? gettext("Interrupted")
    : say("Interrupted or running", gettext("Interrupted"));
};

/** A transaction in the APT history, as Proxmox reports it. */
interface Run {
  comment?: string;
  "command-line"?: string;
  duration: number;
  "end-time"?: number;
  error?: string;
  packages: unknown;
  "requested-by"?: string;
  running?: boolean;
  "start-time": number;
}

export const runState = (run: Run) => {
  if (run.error) {
    return state("error", run.error);
  }
  return run["end-time"] === undefined
    ? state("warn", interrupted(run.running), true)
    : state("on", gettext("OK"), true);
};

function runHtml(run: Run, id: string) {
  const { durationText, renderChanges } = Proxmox.node.APTUtils;
  const started = new Date(run["start-time"] * 1000);
  const facts = [
    runState(run),
    esc(Ext.Date.format(started, "M d H:i:s")),
    run.duration >= 0 && esc(durationText(run)),
    run["requested-by"] && esc(run["requested-by"]),
    run.comment && esc(run.comment),
  ].filter(Boolean);
  const title =
    renderChanges(run.packages) || say("No package changes", gettext("None"));
  // Proxmox's own markup, because its code looks for these when the arrow opens the command.
  const command = run["command-line"]
    ? `<div class="pmx-apt-history-command"><span id="${id}" class="pmx-apt-history-command-text">${esc(run["command-line"])}</span><span class="fa fa-caret-down pmx-apt-history-command-toggle" role="button" tabindex="0" aria-controls="${id}"></span></div>`
    : "";
  return `<div class="pt-run"><h3>${esc(title)}</h3><p>${facts.map((fact) => `<span>${fact}</span>`).join("")}</p></div>${command}`;
}

export function installHistory() {
  wrap(
    Proxmox.node.APTHistorySummary,
    "setTransaction",
    function (stock, record) {
      stock(record);
      if (record) {
        this.update(runHtml(record.data, `${this.id}-command`));
        this.updateCommandToggle();
      }
    }
  );
}

function dressTabs(tabs: Ext.tab.Panel) {
  tabs.minHeight = 220;
  tabs.addCls("pt-tab-rows");
  const bars = tabs.items.items.flatMap((tab: Ext.panel.Panel) =>
    tab.getDockedItems('toolbar[dock="top"]')
  );
  for (const bar of bars) {
    bar.addCls("pt-tab-row");
    bar.setHeight(1);
    bar.minHeight = 0;
    for (const button of bar.query("button")) {
      button.setText(sentence(button.text));
      button.setIconCls("");
    }
  }
}

export function dressHistory(page: Ext.panel.Panel) {
  page.addCls("pt-history");
  for (const field of page.query("toolbar datefield")) {
    field.setEmptyText(field.fieldLabel ?? "");
    field.fieldLabel = "";
    field.hideLabel = true;
  }
  page.items.each((part: Ext.panel.Panel) => {
    if (part.region === "center") {
      part.flex = 5;
      return;
    }
    if (part.isXType("splitter")) {
      part.hide();
      return;
    }
    part.flex = 6;
    part.split = false;
    part.setMargin("0 0 0 24");
    part.addCls("pt-detail");
    part.setScrollable("y");
    const tabs = part.down("tabpanel");
    if (tabs) {
      dressTabs(tabs);
    }
  });
}
