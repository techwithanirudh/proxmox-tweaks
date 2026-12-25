import { addClass, listOf, onCreate } from "../lib/ext.ts";
import type { Config } from "../lib/ext.ts";

const isField = ({ xtype, widget }: Config) =>
  xtype === "widgetcolumn" &&
  /field|combo|picker|selector/i.test(widget?.xtype ?? "");
const isButton = ({ xtype, widget }: Config) =>
  xtype === "actioncolumn" || /button/i.test(widget?.xtype ?? "");

function followRows(grid: any) {
  const [bar] = grid.getDockedItems("toolbar");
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

export function installListFields() {
  onCreate(PVE.form.ListField, {
    before(list) {
      list.margin = "0 0 20 0";
      list.on(
        "beforerender",
        () => {
          const label = list.previousSibling("displayfield");
          if (label && !label.getValue()) {
            label.addCls("pt-label-only");
          }
        },
        null,
        { single: true }
      );
    },
  });
}

export function dressFieldRows(grid: any) {
  const columns = listOf(grid.columns?.items ?? grid.columns);
  if (!(columns[0] && isField(columns[0]))) {
    return;
  }
  addClass(grid, "pt-fields");
  for (const { header, text = header, widget } of columns) {
    if (text && widget?.emptyText === text) {
      delete widget.emptyText;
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
