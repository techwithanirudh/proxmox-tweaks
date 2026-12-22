import { attempt } from "../lib/dom.ts";
import { renamed } from "../lib/wording.ts";
import { labelFields } from "../tables/filter-fields.ts";
import type { Item } from "./controls.ts";

export function dressSecondRow(toolbar: Ext.toolbar.Toolbar) {
  const facts = toolbar.query("displayfield");
  const isInfo =
    toolbar.items.items.some((item: Item) => item.isXType("displayfield")) &&
    !toolbar.down("textfield");
  toolbar.ptFilters = !isInfo;
  toolbar.addCls(isInfo ? "pt-info" : "pt-filters");
  if (isInfo) {
    for (const fact of facts) {
      fact.setValue(renamed(fact.value));
    }
  }
  labelFields(toolbar);
  const labelled = toolbar
    .query("field,fieldcontainer")
    .some((field: Ext.form.field.Base) => field.fieldLabel);
  const filters = labelled ? 77 : 48;
  toolbar.setHeight(isInfo ? 37 : filters);
  toolbar.minHeight = 0;
}

function moveToSecondRow(
  host: Ext.panel.Panel,
  toolbar: Ext.toolbar.Toolbar,
  items: Item[]
) {
  if (items.length) {
    attempt("second row", () => {
      const [row] = host.addDocked(
        { dock: "top", items, xtype: "toolbar" },
        host.dockedItems.indexOf(toolbar) + 1
      );
      dressSecondRow(row as Ext.toolbar.Toolbar);
    });
  }
}

export function makeRoom(host: Ext.panel.Panel, toolbar: Ext.toolbar.Toolbar) {
  const items = () => toolbar.items.items;
  moveToSecondRow(
    host,
    toolbar,
    items().filter((item: Item, i: number, all: Item[]) => {
      const isFact = item.isXType("displayfield");
      const afterFact = all[i - 1]?.isXType("displayfield");
      return isFact || (item.isButton && !item.text && afterFact);
    })
  );
  const filters = items().filter(
    (item: Item) =>
      item.isXType("segmentedbutton") ||
      (item.isXType("field") &&
        !item.isXType("checkbox") &&
        item !== toolbar.items.last())
  );
  if (filters.length > 3) {
    moveToSecondRow(
      host,
      toolbar,
      items().filter(
        (item: Item) =>
          filters.includes(item) || (item.isButton && item.enableToggle)
      )
    );
  }
}
