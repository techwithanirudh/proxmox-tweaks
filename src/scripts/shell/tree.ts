import { attempt, esc, icon } from "../lib/dom.ts";
import { wrap } from "../lib/ext.ts";
import {
  isGuest,
  resourceIcon,
  resourceName,
  statusDot,
  statusOf,
} from "../lib/resources.ts";

const NO_DOT = '<i class="pt-dot none"></i>';

function row(record: Ext.data.TreeModel) {
  const d = record.data;
  const used =
    d.type === "storage" && d.maxdisk > 0
      ? `${Math.floor((d.disk / d.maxdisk) * 100)}%`
      : "";
  const caret = record.isExpandable()
    ? `<i class="x-tree-expander pt-caret">${icon("ph:caret-right", 12)}</i>`
    : "";
  const tags = d.tags
    ? `<span class="pt-tags">${PVE.Utils.renderTags(d.tags, PVE.UIOptions.tagOverrides)}</span>`
    : "";
  const lock = d.lock ? icon("ph:lock-simple", 12) : "";
  return `<span class="pt-node ${statusOf(d)?.name ?? ""}">${icon(resourceIcon(d))}<span class="name">${esc(resourceName(d))}</span>${caret}${tags}${lock}<span class="meta">${isGuest(d) ? d.vmid : used}${statusDot(d) || NO_DOT}</span></span>`;
}

function unfoldOnlyNode(tree: PVE.tree.ResourceTree) {
  const nodes: Ext.data.TreeModel[] = [];
  tree.getRootNode().cascade((record) => {
    if (record.data.type === "node") {
      nodes.push(record);
    }
  });
  if (nodes.length === 1) {
    nodes[0].expand();
  }
  return nodes.length;
}

export function mountTree(tree: PVE.tree.ResourceTree) {
  const column = tree.headerCt.items.getAt(0);
  wrap(column, "innerRenderer", (stock, value, meta, record, ...rest) =>
    resourceName(record.data)
      ? row(record)
      : (stock(value, meta, record, ...rest) ?? value)
  );
  tree.getView().refresh();
  PVE.data.ResourceStore.on("load", function once() {
    if (attempt("tree", () => unfoldOnlyNode(tree))) {
      PVE.data.ResourceStore.un("load", once);
    }
  });
}
