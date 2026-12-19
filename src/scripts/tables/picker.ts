import { attempt, esc, strip } from "../lib/dom.ts";
import { say } from "../lib/wording.ts";
import { lacks, setWidth } from "./widths.ts";

const NONE: Record<string, string> = {
  import: "Nothing to import on this storage",
  iso: "No ISO images on this storage",
  vztmpl: "No templates on this storage",
};

/** Makes the list as wide as its longest cells, up to the window's width. */
function grow(grid: any) {
  if (grid.destroyed || !grid.rendered || !grid.isVisible()) {
    return;
  }
  const bare = !grid.getView().getNodes().length;
  if (grid.getHideHeaders() !== bare) {
    grid.setHideHeaders(bare);
  }
  if (bare) {
    return;
  }
  let more = 0;
  for (const column of grid.headerCt.getVisibleGridColumns()) {
    const missing = lacks(grid, column, 18);
    if (missing) {
      setWidth(column, column.getWidth() + missing);
      more += missing;
    }
  }
  if (more) {
    const most = Ext.getBody().getWidth() - 48;
    grid.setWidth(Math.min(grid.getWidth() + more, most));
    grid.pickerField.alignPicker();
  }
}

/** The table that opens under a field, such as the list of ISO images. */
export function preparePicker(grid: any) {
  const stock = strip(grid.emptyText || grid.viewConfig?.emptyText || "");
  const none =
    NONE[grid.pickerField.storageContent] ?? "Nothing to choose from";
  grid.viewConfig = {
    ...grid.viewConfig,
    deferEmptyText: true,
    emptyText: esc(stock || say(none, gettext("No data"))),
  };
  delete grid.emptyText;
  const later = Ext.Function.createBuffered(
    () => attempt("picker", () => grow(grid)),
    10
  );
  grid.on({
    afterrender: () => grid.getView().on("refresh", later),
    show: later,
  });
}
