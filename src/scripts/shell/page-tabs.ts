import {
  attempt,
  block,
  esc,
  icon,
  on,
  strip,
  whenRendered,
} from "../lib/dom.ts";
import type { Resource } from "../lib/resources.ts";
import { say, sentence } from "../lib/wording.ts";
import { actionButtons } from "./actions.ts";
import { openMenu } from "./menu.ts";
import { ourLabel, TABS } from "./sections.ts";
import { markTabs } from "./slider.ts";

interface Tab {
  name: string;
  pages: Ext.data.TreeModel[];
  menu?: boolean;
}

type NameOf = (page: Ext.data.TreeModel) => string;

const MORE = "More";
const GAP = 24;

const moreOf = (tabs: Tab[]): Tab => {
  const last = tabs.find((tab) => tab.name === MORE);
  if (last) {
    return last;
  }
  const more = { menu: true, name: MORE, pages: [] };
  tabs.push(more);
  return more;
};

const withSubpages = (page: Ext.data.TreeModel): Ext.data.TreeModel[] => [
  page,
  ...page.childNodes.flatMap(withSubpages),
];

function groupPages(top: Ext.data.TreeModel[], kind: string, nameOf: NameOf) {
  const left = new Map(top.map((page) => [page.data.id, page]));
  const take = (id: string) => {
    const page = left.get(id);
    left.delete(id);
    return page ? withSubpages(page) : [];
  };
  const tabs: Tab[] = [];
  for (const entry of TABS[kind] ?? [...left.keys()]) {
    if (typeof entry === "string") {
      tabs.push(
        ...take(entry).map((page) => ({ name: nameOf(page), pages: [page] }))
      );
    } else {
      const [name, ...ids] = entry;
      const pages = ids.flatMap(take);
      if (pages.length) {
        tabs.push({ menu: true, name, pages });
      }
    }
  }
  if (left.size) {
    moreOf(tabs).pages.push(...[...left.values()].flatMap(withSubpages));
  }
  return tabs;
}

const tabHtml = ({ name, menu }: Tab) =>
  `<button type="button" role="tab" class="pt-tab" ${menu ? 'aria-haspopup="menu" ' : ""}data-label="${esc(name)}">${menu ? `<span>${esc(name)}${icon("ph:caret-down", 12, "dim")}</span>` : esc(name)}</button>`;

function tabRow(
  el: HTMLElement,
  room: () => number,
  list: Ext.list.Tree,
  all: Tab[],
  nameOf: NameOf
) {
  let shown: Tab[] = [];
  const buttons = () => [...el.querySelectorAll<HTMLElement>(".pt-tab")];

  const select = () => {
    const page = list.getSelection();
    markTabs(el, (_, i) => shown[i].pages.includes(page));
  };
  const open = (tab: Tab, anchor: HTMLElement) => {
    if (!tab.menu) {
      list.setSelection(tab.pages[0]);
      return;
    }
    openMenu(
      anchor,
      tab.pages.map((page) => ({
        label: nameOf(page),
        on: page === list.getSelection(),
        run: () => list.setSelection(page),
      }))
    );
  };
  const openOnClick = (button: HTMLElement, i: number) =>
    on(button, "click", () => open(shown[i], button));
  const paint = () => {
    for (const tab of buttons()) {
      tab.remove();
    }
    el.insertAdjacentHTML("beforeend", shown.map(tabHtml).join(""));
  };
  const draw = () => {
    shown = all.map((tab) => ({ ...tab, pages: [...tab.pages] }));
    paint();
    while (el.offsetWidth > room() && shown.length > 2) {
      const more = moreOf(shown);
      const [last] = shown.splice(-2, 1);
      more.pages.unshift(...last.pages);
      paint();
    }
    buttons().forEach(openOnClick);
    select();
  };
  return { draw, select };
}

const kindOf = ({ type = "root", id }: Partial<Resource>) =>
  !TABS[type] && id === "root" ? "root" : type;

export function mountTabs(panel: PVE.panel.Config) {
  const list = panel.down("treelist#menu");
  const [stockBar] = panel.getDockedItems('toolbar[dock="top"]');
  const [side] = panel.getDockedItems('toolbar[dock="left"]');
  if (!list?.getStore() || !stockBar) {
    return;
  }
  const bar = block(
    "pt-tabbar",
    '<div><div class="pt-tabs" role="tablist"></div><div class="pt-actions"></div></div>',
    { dock: "top", height: 58 }
  );
  Ext.suspendLayouts();
  panel.insertDocked(0, bar);
  side.hide();
  stockBar.hide();
  Ext.resumeLayouts(true);

  const kind = kindOf(panel.pveSelNode.data);
  const nameOf = ({ data }: Ext.data.TreeModel) =>
    say(
      ourLabel(kind, data.id) ?? sentence(strip(data.text)),
      strip(data.text)
    );
  const tabs = groupPages(list.getStore().getRoot().childNodes, kind, nameOf);

  whenRendered(bar, () => {
    const el = bar.el.dom;
    const actions = el.querySelector(".pt-actions");
    const drawActions = actionButtons(actions, panel, stockBar);
    drawActions();
    const row = tabRow(
      el.querySelector(".pt-tabs"),
      () =>
        actions.parentElement.clientWidth - 2 * GAP - actions.offsetWidth - GAP,
      list,
      tabs,
      nameOf
    );
    row.draw();
    let width = 0;
    const resized = new ResizeObserver(([{ contentRect }]) => {
      if (Math.abs(contentRect.width - width) > 1) {
        ({ width } = contentRect);
        row.draw();
      }
    });
    resized.observe(el);
    list.on("selectionchange", () => {
      if (!panel.destroyed && !panel.destroying) {
        row.select();
      }
    });
    const timer = Ext.TaskManager.start({
      interval: 500,
      run: () => (panel.destroyed ? false : attempt("actions", drawActions)),
    });
    panel.on("destroy", () => {
      resized.disconnect();
      Ext.TaskManager.stop(timer);
    });
  });
}
