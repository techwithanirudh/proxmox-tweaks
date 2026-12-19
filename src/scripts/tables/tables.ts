import { none, usage, yes } from "../lib/cells.ts";
import { attempt, strip } from "../lib/dom.ts";
import { onCreate, wrap } from "../lib/ext.ts";
import type { Config } from "../lib/ext.ts";
import { whenAnswered } from "../lib/loading.ts";
import { sentence } from "../lib/wording.ts";
import { card, cardFor, installEmptyText, setEmptyText } from "./empty.ts";
import { installFailures, reportFailures } from "./failures.ts";
import { dressFieldRows } from "./field-rows.ts";
import { fit, showWaiting, stopWaiting } from "./fit.ts";
import { groupCards, orderGroups } from "./groups.ts";
import { dressKeyValue, isKeyValue } from "./key-value.ts";
import { installNames, installSavedColumns } from "./names.ts";
import { installOffTables } from "./off.ts";
import { preparePicker } from "./picker.ts";
import { planColumns } from "./plan.ts";
import type { Plan } from "./plan.ts";
import { planFor } from "./plans/plans.ts";
import { tableOf } from "./state.ts";
import { capital } from "./values.ts";
import { fitHeadings } from "./widths.ts";

const MOST_WAIT = 8000;
/** Some tables change without an event, so we look again after these times. */
const LOOK_AGAIN = [70, 600, 2000, 5000];

function plainCell(value: unknown) {
  if (typeof value === "boolean") {
    return yes(value);
  }
  return value === "" || value === null || value === undefined ? none : value;
}

/** A column that we have no plan for. */
function tidyColumn(column: Config) {
  if (column.isComponent) {
    return;
  }
  const key = column.text ? "text" : "header";
  if (typeof column[key] === "string") {
    column[key] = /^url$/i.test(column[key]) ? "URL" : sentence(column[key]);
  }
  if (
    column.xtype === "widgetcolumn" &&
    /ProgressBar/i.test(column.widget?.xtype)
  ) {
    delete column.xtype;
    delete column.widget;
    delete column.tdCls;
    column.width = 170;
    column.renderer = (value: unknown) => usage(Number(value));
  }
  if (column.align === "center" && !/action|check|widget/.test(column.xtype)) {
    column.align = "left";
  }
  if (!(column.renderer || column.xtype || column.formatter || column.tpl)) {
    column.renderer = plainCell;
  }
}

/** "In" and "Out" under a shared heading "Traffic" become "In traffic" and "Out traffic". */
const splitHeading = (column: Config) =>
  column.columns && column.text
    ? column.columns.map((part: Config) => ({
        ...part,
        header: undefined,
        text: capital(
          sentence(`${strip(part.text ?? part.header)} ${strip(column.text)}`)
        ),
      }))
    : column;

function arrangeColumns(grid: any, plan?: Plan) {
  if (plan && grid.columns) {
    grid.stateful = false;
    grid.columns = planColumns(plan, grid.columns);
    grid.forceFit = false;
    if (/^proxmoxNodeAPT/.test(grid.xtype)) {
      groupCards(grid, plan);
    }
  } else if (isKeyValue(grid.columns)) {
    dressKeyValue(grid);
  } else if (Array.isArray(grid.columns)) {
    if (!grid.floating) {
      grid.columns = grid.columns.flatMap(splitHeading);
    }
    grid.columns.forEach(tidyColumn);
  }
  if (Array.isArray(grid.columns) && !grid.hideHeaders) {
    fitHeadings(grid.columns);
  }
}

function prepareCard(grid: any) {
  const table = tableOf(grid);
  if (grid.floating || (grid.hideHeaders && !table.grouped)) {
    return;
  }
  table.card = cardFor(grid);
  setEmptyText(grid, card(table.card));
}

/** Pickers, the sidebar and tables in dialogs keep more of Proxmox's own ways. */
const isOurs = (grid: any) =>
  grid.xtype !== "pveResourceTree" && !grid.floating && !grid.up("window");

/** Proxmox watches its Ceph tables itself, except the second one on a page. */
const reportsFailures = (grid: any) =>
  /ceph/i.test(grid.xtype) && !(grid.type && !grid.showCephInstallMask);

function followLayout(grid: any) {
  grid.on("afterlayout", () => {
    const style = grid.body?.dom.style;
    style?.setProperty("--pt-room", style.height || "100%");
    if (grid.hasCls("pt-wait")) {
      attempt("skeleton", () => showWaiting(grid));
    }
  });
}

/** Looks again whenever rows, size or answers change. */
function followRows(grid: any) {
  const table = tableOf(grid);
  const refit = Ext.Function.createBuffered(
    () => attempt("table", () => fit(grid)),
    10
  );
  table.refit = refit;
  grid.getView().on({
    afteritemcollapse: refit,
    afteritemexpand: refit,
    itemadd: refit,
    itemremove: refit,
    itemupdate: refit,
    refresh: refit,
    resize: refit,
  });
  grid.on("resize", refit);
  refit();
  for (const delay of LOOK_AGAIN) {
    Ext.defer(() => {
      if (!grid.destroyed) {
        refit();
      }
    }, delay);
  }
  whenAnswered(grid, refit);
  if (table.detail) {
    Ext.defer(() => {
      table.idle = true;
      refit();
    }, 600);
  }
}

function dressTable(grid: any) {
  const table = tableOf(grid);
  table.ours = true;
  table.headings = !grid.hideHeaders;
  grid.addCls("pt-table pt-asking");
  if (table.grouped) {
    grid.addCls("pt-grouped");
  } else if (grid.hideHeaders) {
    grid.addCls("pt-headless");
  }
  if (!grid.getView().getNodes().length) {
    grid.addCls("pt-wait");
    Ext.defer(() => {
      if (!grid.destroyed) {
        stopWaiting(grid);
      }
    }, MOST_WAIT);
  }
  followLayout(grid);
  followRows(grid);
  if (!reportsFailures(grid)) {
    attempt("failures", () => reportFailures(grid));
  }
}

export function installTables() {
  attempt("names", installNames);
  attempt("saved columns", installSavedColumns);
  attempt("failures", installFailures);
  attempt("empty text", installEmptyText);
  attempt("greyed out tables", installOffTables);
  attempt("ACME", () =>
    // Without an answer Proxmox throws here, and Ext then never lays out a page again.
    wrap(
      (PVE.node.ACME.prototype as any).config.controller,
      "onAccountsLoad",
      (stock, store, records, ...rest) => stock(store, records ?? [], ...rest)
    )
  );
  onCreate(Ext.panel.Table as any, {
    after(grid: any) {
      if (tableOf(grid).grouped) {
        orderGroups(grid);
      }
      grid.on(
        "afterrender",
        () => {
          if (isOurs(grid)) {
            attempt("table", () => dressTable(grid));
          }
        },
        null,
        { single: true }
      );
    },
    before(grid: any) {
      const plan = planFor(grid);
      tableOf(grid).planned = !!plan;
      attempt("field rows", () => dressFieldRows(grid));
      attempt("columns", () => arrangeColumns(grid, plan));
      attempt("empty card", () => prepareCard(grid));
      if (grid.floating && grid.pickerField) {
        attempt("picker", () => preparePicker(grid));
      }
    },
  });
}
