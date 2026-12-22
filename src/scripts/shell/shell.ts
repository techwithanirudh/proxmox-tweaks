import { attempt, q } from "../lib/dom.ts";
import { mountSidebar } from "./sidebar.ts";
import { mountTasks } from "./tasks.ts";
import { titleBar } from "./title-bar.ts";
import { mountTree } from "./tree.ts";

const ABOVE_TITLE_BAR = 30;

export function mountShell(ws: PVE.StdWorkspace) {
  const north = ws.down("[region=north]");
  const west = ws.down("[region=west]");
  const south = ws.down("pveStatusPanel");
  const tree = ws.down("pveResourceTree");
  const content = ws.down("#content");
  const create = ["Create VM", "Create CT"].map((text) =>
    q("button", ws).find((b) => b.text === gettext(text))
  );

  Ext.suspendLayouts();
  for (const region of [west, south, content, north]) {
    region.setMargin(0);
    region.stateful = false;
  }
  west.weight = ABOVE_TITLE_BAR;
  content.addCls("pt-content");
  south.addCls("pt-south");
  for (const splitter of ws.query("bordersplitter")) {
    splitter[splitter.vertical ? "setWidth" : "setHeight"](0);
    splitter.addCls("pt-gone");
  }
  mountSidebar(ws, west, north);
  north.items.each((item: Ext.Component) => {
    item.hide();
    item.minWidth = 0;
    item.flex = undefined;
  });
  north.add(titleBar(ws, tree, create));
  north.setHeight(58);
  mountTasks(south);
  Ext.resumeLayouts(true);

  attempt("tree", () => mountTree(tree));
  return tree;
}
