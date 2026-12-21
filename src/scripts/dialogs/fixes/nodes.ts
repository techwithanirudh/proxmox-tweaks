import { chartCard } from "../../lib/chart/chart.ts";
import { attempt, block } from "../../lib/dom.ts";
import { onCreate, wrap } from "../../lib/ext.ts";
import { sentence } from "../../lib/wording.ts";

export function fixNodes() {
  if (PVE.Utils.sdndnsSchema?.powerdns) {
    PVE.Utils.sdndnsSchema.powerdns.name = "PowerDNS";
  }
  onCreate(PVE.form.CorosyncLinkSelector, {
    after(panel) {
      panel.bodyPadding = "4 1";
      const [shown, number, network, remove, text] = panel.items.items;
      if (!text.text) {
        text.hide();
      }
      shown.width = 64;
      shown.labelWidth = 36;
      number.width = 112;
      number.labelWidth = 36;
      network.width = undefined;
      network.flex = 1;
      network.margin = "0 8";
      remove.width = 36;
      remove.height = 36;
    },
  });
  onCreate(PVE.ClusterJoinNodeWindow, {
    after(win) {
      const pair = win.down("field[name=hostname]").ownerCt;
      pair.width = undefined;
      pair.margin = "0 0 10 0";
      pair.items.each((field: Ext.Component, i: number) => {
        field.margin = i ? "0 0 20 8" : "0 8 20 0";
      });
    },
  });
  onCreate(PVE.node.CreateZFS, {
    after(win) {
      win
        .query("component")
        .find((c: Ext.Component) => /pmx-hint/.test(`${c.userCls} ${c.cls}`))
        ?.setMargin("12 0 20 0");
      const widths: Record<string, number> = { order: 120, size: 110 };
      for (const column of win.down("grid")?.columns ?? []) {
        if (widths[column.dataIndex]) {
          column.flex = undefined;
          column.width = widths[column.dataIndex];
        }
      }
    },
  });
  onCreate(PVE.storage?.wizard?.NodeIdentities, {
    after(grid) {
      grid.margin = "0 0 20 0";
      for (const button of grid.query("toolbar button")) {
        button.setText(sentence(button.text ?? ""));
        button.setIconCls("");
      }
    },
  });
  onCreate(Proxmox.window.AddTotp, {
    after(win) {
      const button = win.lookupReference("randomize_button");
      if (button) {
        button.margin = "29 0 0 3";
      }
    },
  });
  onCreate(Proxmox.window.AccessLogStats, { after: drawAccessChart });
}

function drawAccessChart(win: Proxmox.window.AccessLogStats) {
  const chart = win.down("#histogram");
  const host = block("pt-stats-chart", "<div></div>", {
    height: 260,
    margin: "0 0 20 0",
  });
  chart.hide();
  win.down("#summary").padding = "0 0 16 0";
  win.insert(win.items.indexOf(chart), host);
  host.on("afterrender", () =>
    attempt("chart", () => {
      const card = chartCard(chart);
      host.el.dom.replaceChildren(card.el);
      wrap(chart, "setTitle", (stock, title) => {
        const heading = card.el.querySelector("h3");
        if (heading) {
          heading.textContent = sentence(title);
        }
        return stock(title);
      });
      win.on("destroy", card.stop);
    })
  );
}
