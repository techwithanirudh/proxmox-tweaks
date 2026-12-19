import { attempt } from "../lib/dom.ts";
import { renamed } from "../lib/wording.ts";
import { labelFields } from "../tables/filter-fields.ts";

/** A toolbar under the page's bar: filters with a label on top, or a line of facts. */
export function dressSecondRow(toolbar: any) {
  const facts = toolbar.query("displayfield");
  const isInfo =
    toolbar.items.items.some((item: any) => item.isXType("displayfield")) &&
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
    .some((field: any) => field.fieldLabel);
  const filters = labelled ? 77 : 48;
  toolbar.setHeight(isInfo ? 37 : filters);
  toolbar.minHeight = 0;
}

function moveToSecondRow(host: any, toolbar: any, items: any[]) {
  if (items.length) {
    attempt("second row", () => {
      const [row] = host.addDocked(
        { dock: "top", items, xtype: "toolbar" },
        host.dockedItems.indexOf(toolbar) + 1
      );
      dressSecondRow(row);
    });
  }
}

/** Facts, and filters when there are more than three, get a row of their own. */
export function makeRoom(host: any, toolbar: any) {
  const items = () => toolbar.items.items;
  moveToSecondRow(
    host,
    toolbar,
    items().filter((item: any, i: number, all: any[]) => {
      const isFact = item.isXType("displayfield");
      const afterFact = all[i - 1]?.isXType("displayfield");
      return isFact || (item.isButton && !item.text && afterFact);
    })
  );
  const filters = items().filter(
    (item: any) =>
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
        (item: any) =>
          filters.includes(item) || (item.isButton && item.enableToggle)
      )
    );
  }
}
