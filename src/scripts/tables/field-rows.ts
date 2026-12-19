import { addClass, listOf } from "../lib/ext.ts";
import type { Config } from "../lib/ext.ts";

const isField = ({ xtype, widget }: Config) =>
  xtype === "widgetcolumn" &&
  /field|combo|picker|selector/i.test(widget?.xtype ?? "");
const isButton = ({ xtype, widget }: Config) =>
  xtype === "actioncolumn" || /button/i.test(widget?.xtype ?? "");

/** Keeps the table's height at its rows. Without rows only the button to add one stays. */
function followRows(grid: any) {
  const [bar] = grid.getDockedItems("toolbar");
  if (bar?.dock === "top") {
    return;
  }
  if (!bar) {
    grid.addCls("pt-fields-bare");
  }
  const refit = () => {
    const bare = !grid.getStore().getCount();
    if (bar) {
      grid.toggleCls("pt-fields-none", bare);
      grid.updateLayout();
    } else {
      grid.setHidden(bare);
    }
  };
  refit();
  grid.on("show", refit);
  grid.mon(grid.getStore(), {
    add: refit,
    clear: refit,
    refresh: refit,
    remove: refit,
  });
}

/** A table in a dialog whose rows are fields, such as the ports of a mapping. */
export function dressFieldRows(grid: any) {
  const columns = listOf(grid.columns?.items ?? grid.columns);
  if (!(columns[0] && isField(columns[0]))) {
    return;
  }
  addClass(grid, "pt-fields");
  for (const { header, text = header, widget } of columns) {
    if (text && widget?.emptyText === text) {
      delete widget.emptyText; // the heading says it already
    }
  }
  const last = columns.at(-1);
  if (isButton(last)) {
    delete last.flex;
    last.width = last.xtype === "actioncolumn" ? 46 : 54;
  }
  grid.height = undefined;
  grid.minHeight = 0;
  grid.maxHeight = 340;
  grid.margin = 0;
  grid.on("afterrender", () => followRows(grid));
}
