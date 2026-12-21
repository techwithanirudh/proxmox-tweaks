import {
  attempt,
  block,
  esc,
  icon,
  on,
  strip,
  whenRendered,
} from "../lib/dom.ts";
import { resourceName, statusDot } from "../lib/resources.ts";
import { say } from "../lib/wording.ts";
import { button } from "./button.ts";
import { press } from "./commands.ts";
import { openMenu } from "./menu.ts";

const SEPARATOR =
  '<svg class="pt-i sep" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M10.75 8.75L14.25 12L10.75 15.25" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function pathTo(selected: Ext.data.TreeModel) {
  const path: Ext.data.TreeModel[] = [];
  for (
    let record: Ext.data.TreeModel | null = selected;
    record;
    record = record.parentNode
  ) {
    const { type, groupbyid } = record.data;
    if (
      record.isRoot() ||
      record === selected ||
      type === "node" ||
      groupbyid
    ) {
      path.unshift(record);
    }
  }
  return path;
}

const crumb = (record: Ext.data.TreeModel) =>
  record.isRoot()
    ? `<span class="ic">${icon("ph:buildings")}</span><span>${esc(say("Datacenter", strip(record.data.text)))}</span>`
    : `<span>${esc(resourceName(record.data))}</span>`;

function titleHtml(selected: Ext.data.TreeModel) {
  const path = pathTo(selected)
    .map((record) =>
      record === selected
        ? `<b>${crumb(record)}</b>`
        : `<a href="#" data-id="${esc(record.data.id)}">${crumb(record)}</a>${SEPARATOR}`
    )
    .join("");
  const create = button("primary pt-create", say("Create", gettext("Create")), {
    caret: true,
    glyph: "ph:plus",
  });
  return `<nav aria-label="Location">${path}${statusDot(selected.data)}</nav>${create}`;
}

export function titleBar(
  ws: PVE.StdWorkspace,
  tree: PVE.tree.ResourceTree,
  create: (Ext.button.Button | undefined)[]
) {
  const bar = block("pt-titlebar", "<div></div>", { flex: 1, height: 58 });
  const [vm, ct] = create as Ext.button.Button[];
  let drawn = "";

  const openCreate = (anchor: HTMLElement) =>
    openMenu(
      anchor,
      [
        {
          icon: "ph:desktop",
          label: say("Virtual machine", gettext("Create VM")),
          off: vm.disabled,
          run: () => press(vm),
        },
        {
          icon: "ph:cube",
          label: say("Container", gettext("Create CT")),
          off: ct.disabled,
          run: () => press(ct),
        },
      ],
      { align: "end" }
    );

  const draw = () =>
    attempt("title bar", () => {
      const [selected] = tree.getSelection();
      const html = selected && bar.el && titleHtml(selected);
      if (!html || html === drawn) {
        return;
      }
      drawn = html;
      const root = bar.el.dom.firstElementChild;
      root.innerHTML = html;
      for (const link of root.querySelectorAll("a")) {
        on(link, "click", (event) => {
          event.preventDefault();
          ws.selectById(link.dataset.id);
        });
      }
      const opener = root.querySelector(".pt-create");
      on(opener, "click", () => openCreate(opener));
    });

  whenRendered(bar, draw);
  tree.on("selectionchange", draw);
  PVE.data.ResourceStore.on("load", draw);
  return bar;
}
