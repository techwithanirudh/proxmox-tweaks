import {
  attempt,
  block,
  esc,
  icon,
  on,
  strip,
  whenRendered,
} from "../lib/dom.ts";
import { say, sentence } from "../lib/wording.ts";
import { actionButtons } from "./actions.ts";
import { openMenu } from "./menu.ts";
import { label, TABS } from "./sections.ts";
import { slider } from "./slider.ts";

interface Tab {
  name: string;
  /** Proxmox's own menu entries. More than one page opens as a menu. */
  pages: any[];
  menu?: boolean;
}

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

/** Groups the pages Proxmox offers by our plan. A page we don't know goes under More. */
function groupPages(pages: any[], kind: string, nameOf: (page: any) => string) {
  const left = new Map(pages.map((page) => [page.data.id, page]));
  const take = (id: string) => {
    const page = left.get(id);
    left.delete(id);
    return page;
  };
  const tabs: Tab[] = [];
  for (const entry of TABS[kind] ?? [...left.keys()]) {
    if (typeof entry === "string") {
      const page = take(entry);
      if (page) {
        tabs.push({ name: nameOf(page), pages: [page] });
      }
    } else {
      const [name, ...ids] = entry;
      const group = ids.map(take).filter(Boolean);
      if (group.length) {
        tabs.push({ menu: true, name, pages: group });
      }
    }
  }
  if (left.size) {
    moreOf(tabs).pages.push(...left.values());
  }
  return tabs;
}

const tabHtml = ({ name, menu }: Tab) =>
  `<button type="button" role="tab" class="pt-tab" ${menu ? 'aria-haspopup="menu" ' : ""}data-label="${esc(name)}">${menu ? `<span>${esc(name)}${icon("ph:caret-down", 12, "dim")}</span>` : esc(name)}</button>`;

/** Keeps the row of tabs in step with Proxmox's own list of pages. */
function tabRow(
  el: HTMLElement,
  room: () => number,
  list: any,
  all: Tab[],
  nameOf: (page: any) => string
) {
  let shown: Tab[] = [];
  let place: ReturnType<typeof slider> | undefined;
  const buttons = () => [...el.querySelectorAll<HTMLElement>(".pt-tab")];

  const select = () => {
    const page = list.getSelection();
    for (const [i, tab] of buttons().entries()) {
      tab.setAttribute("aria-selected", String(shown[i].pages.includes(page)));
    }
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
    place ??= slider(el);
    place(true);
  };
  return { draw, select };
}

const kindOf = ({ type = "root", id }: any) =>
  !TABS[type] && id === "root" ? "root" : type;

/** Replaces the menu on the left of a node, guest or storage with tabs, and its toolbar with two buttons. */
export function mountTabs(panel: any) {
  const list = panel.down("treelist#menu");
  const [stockBar] = panel.getDockedItems('toolbar[dock="top"]');
  const [side] = panel.getDockedItems('toolbar[dock="left"]');
  if (!list?.getStore() || !stockBar) {
    return;
  }
  const bar = block(
    "pt-tabbar",
    '<div><div class="pt-tabs" role="tablist"><i class="ind"></i></div><div class="pt-actions"></div></div>',
    { dock: "top", height: 58 }
  );
  Ext.suspendLayouts();
  panel.insertDocked(0, bar);
  side.hide();
  stockBar.hide();
  Ext.resumeLayouts(true);

  const kind = kindOf(panel.pveSelNode.data);
  const nameOf = ({ data }: any) =>
    say(label(kind, data.id) ?? sentence(strip(data.text)), strip(data.text));
  const pages: any[] = [];
  list
    .getStore()
    .getRoot()
    .cascade((page: any) => {
      if (!page.isRoot()) {
        pages.push(page);
      }
    });
  const tabs = groupPages(pages, kind, nameOf);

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
