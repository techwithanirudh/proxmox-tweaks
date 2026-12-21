import { attempt, esc, strip } from "../lib/dom.ts";
import { say } from "../lib/wording.ts";
import { lacks, setWidth } from "./widths.ts";

const NONE: Record<string, string> = {
  import: "Nothing to import on this storage",
  iso: "No ISO images on this storage",
  vztmpl: "No templates on this storage",
};

/** A grid that a combo grid field opens as its picker. */
export type PickerGrid = Ext.panel.Table &
  Required<Pick<Ext.panel.Table, "pickerField">>;

function grow(grid: PickerGrid) {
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
    const missing = lacks(grid, column);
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

export function preparePicker(grid: PickerGrid) {
  const stock = strip(grid.emptyText || grid.viewConfig?.emptyText || "");
  const none =
    NONE[grid.pickerField.storageContent as string] ?? "Nothing to choose from";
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
