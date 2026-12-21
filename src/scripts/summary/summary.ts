import { chartCard } from "../lib/chart/chart.ts";
import { attempt, block, on, whenRendered } from "../lib/dom.ts";
import { wrap } from "../lib/ext.ts";
import { patch } from "../lib/patch.ts";
import { say } from "../lib/wording.ts";
import { cephPage } from "./ceph.ts";
import { datacenterPage } from "./datacenter.ts";
import { guestPage } from "./guest.ts";
import { nodePage } from "./node.ts";
import type { SummaryPage } from "./page.ts";
import { rangeBar } from "./range-bar.ts";
import { storagePage } from "./storage.ts";

type Summarize = (page: Ext.panel.Panel, type?: string) => SummaryPage;

// Each function takes the class its xtype names.
const PAGES = {
  pveDcSummary: datacenterPage,
  pveGuestSummary: guestPage,
  pveNodeCephStatus: cephPage,
  pveNodeSummary: nodePage,
  pveStorageSummary: storagePage,
} as unknown as Record<string, Summarize>;

export const hasSummary = (page: Ext.Component) => page.xtype in PAGES;

function applyColumns(page: Ext.panel.Panel) {
  const columns = Number.parseInt(Ext.state.Manager.get("summarycolumns"), 10);
  whenRendered(page.ptRoot, () => {
    const { style } = page.ptRoot.el.dom;
    if (columns > 0) {
      style.setProperty("--charts", columns);
    } else {
      style.removeProperty("--charts");
    }
  });
}

export function installSummary() {
  for (const name of ["updateColumnWidth", "updateColumns"] as const) {
    wrap(Proxmox.Utils, name, (stock, page?, ...rest) =>
      page.ptRoot ? applyColumns(page) : stock(page, ...rest)
    );
  }
}

type ActButton = HTMLElement & { dataset: { act: string } };

const section = (html: string) => {
  const el = document.createElement("div");
  el.className = "pt-section";
  patch(el, html);
  return el;
};

function addCharts(box: Element, { bar, charts, chartsOn, tall }: SummaryPage) {
  if (!charts.length) {
    return;
  }
  const title = bar ? section(bar) : rangeBar(say("Usage", gettext("Usage")));
  const grid = document.createElement("div");
  grid.className = `pt-charts${charts.length === 1 ? " one" : ""}`;
  box.append(title, grid);
  const cards = charts.flatMap(
    (chart) =>
      attempt("chart", () => {
        const card = chartCard(chart);
        if (tall) {
          card.el.dataset.h = "240";
        }
        grid.append(card.el);
        return card;
      }) ?? []
  );
  const draw = () => {
    for (const card of cards) {
      card.draw();
    }
  };
  const show = () => {
    const hidden = !!chartsOn && !chartsOn();
    if (grid.hidden !== hidden) {
      title.hidden = hidden;
      grid.hidden = hidden;
      if (!hidden) {
        draw();
      }
    }
  };
  const stop = () => {
    for (const card of cards) {
      card.stop();
    }
  };
  return { draw, show, stop };
}

export function mountSummary(page: Ext.panel.Panel, type?: string) {
  const spec = PAGES[page.xtype](page, type);
  page.addCls("pt-summary-page");
  page.setBodyStyle("padding", 0);
  for (const bar of page.getDockedItems("toolbar")) {
    bar.hide();
  }
  page.items.each((item: Ext.Component) => {
    item.addCls("pt-off");
    item.hide();
  });
  const root = block("pt-summary", "<div></div>", {
    columnWidth: 1,
    margin: 0,
    minHeight: 0,
    padding: 0,
  });
  page.insert(0, root);
  page.ptRoot = root;
  applyColumns(page);
  whenRendered(root, () => {
    const box = root.el.dom.firstElementChild;
    const parts = spec.parts.map((html, i) => {
      const el = section(spec.wait[i]?.() ?? "");
      box.append(el);
      return { el, html };
    });
    box.setAttribute("aria-busy", "true");
    const charts = addCharts(box, spec);
    let height = 0;
    const draw = () =>
      attempt("summary", () => {
        if (page.destroyed || !spec.ready()) {
          return;
        }
        for (const { el, html } of parts) {
          patch(el, html());
        }
        charts?.show();
        box.removeAttribute("aria-busy");
        if (box.offsetHeight !== height) {
          height = box.offsetHeight;
          page.updateLayout();
        }
      });
    page.ptDraw = draw;
    for (const store of spec.stores) {
      page.mon(store, { datachanged: draw, load: draw });
    }
    if (spec.timer) {
      const timer = Ext.TaskManager.start({
        interval: spec.timer,
        run: () => {
          draw();
          return !page.destroyed;
        },
      });
      page.on("destroy", () => Ext.TaskManager.stop(timer));
    }
    on(box, "click", ({ target }) => {
      const button = target.closest<ActButton>("[data-act]");
      if (button) {
        attempt("action", () => spec.acts[button.dataset.act]?.(button));
      }
    });
    page.on("destroy", () => charts?.stop());
    charts?.show();
    draw();
    charts?.draw();
  });
}
