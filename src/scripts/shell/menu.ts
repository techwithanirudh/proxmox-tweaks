import { esc, icon } from "../lib/dom.ts";
import { addClass, onCreate, wrap } from "../lib/ext.ts";
import { sentence } from "../lib/wording.ts";

export interface MenuItem {
  label: string;
  icon?: string;
  /** Has a check mark. */
  on?: boolean;
  off?: boolean;
  danger?: boolean;
  run?: () => void;
}
type Entry = MenuItem | "-";
interface Options {
  align?: "start" | "end";
  side?: "top" | "bottom";
  /** As wide as the row the anchor is in. */
  fill?: boolean;
}

const GAP = 8;
const DANGER = /^(Stop|Remove|Destroy|Delete|Wipe Disk)$/;

let current: { anchor: HTMLElement; close: () => void } | undefined;

/** Drops separators that have nothing to separate. */
const tidy = (entries: Entry[]) =>
  entries.filter(
    (entry, i, all) =>
      entry !== "-" || (i > 0 && i < all.length - 1 && all[i - 1] !== "-")
  );

function itemRow(item: MenuItem) {
  const row = document.createElement("div");
  row.className = `pt-menu-item${item.danger ? " danger" : ""}${item.off ? " off" : ""}`;
  row.setAttribute("role", "menuitem");
  row.dataset.label = item.label;
  row.tabIndex = -1;
  if (item.off) {
    row.setAttribute("aria-disabled", "true");
  }
  row.innerHTML = `${item.icon ? icon(item.icon) : ""}<span>${esc(item.label)}</span>${item.on ? icon("ph:check", 16, "end") : ""}`;
  row.addEventListener("click", () => {
    if (!item.off) {
      current?.close();
      item.run?.();
    }
  });
  row.addEventListener("pointermove", () => row.focus({ preventScroll: true }));
  return row;
}

function separator() {
  const line = document.createElement("div");
  line.className = "pt-menu-sep";
  return line;
}

function place(
  menu: HTMLElement,
  anchor: HTMLElement,
  { align, side, fill }: Options
) {
  if (fill) {
    const row = anchor.parentElement as HTMLElement;
    const { paddingLeft, paddingRight } = getComputedStyle(row);
    menu.style.width = `${row.clientWidth - Number.parseFloat(paddingLeft) - Number.parseFloat(paddingRight)}px`;
  }
  const box = anchor.getBoundingClientRect();
  const { offsetWidth: width, offsetHeight: height } = menu;
  const atEnd = align === "end";
  const above =
    side === "top" ||
    (box.bottom + GAP + height > innerHeight - GAP && box.top > height);
  const left = atEnd ? box.right - width : box.left;
  menu.style.left = `${Math.max(GAP, Math.min(left, innerWidth - width - GAP))}px`;
  menu.style.top = `${above ? Math.max(GAP, box.top - GAP - height) : box.bottom + GAP}px`;
  menu.style.transformOrigin = `${atEnd ? "right" : "left"} ${above ? "bottom" : "top"}`;
}

function handleKeys(menu: HTMLElement, anchor: HTMLElement) {
  menu.addEventListener("keydown", (event) => {
    const rows = [...menu.querySelectorAll<HTMLElement>(".pt-menu-item")];
    const at = rows.indexOf(document.activeElement as HTMLElement);
    const taken = () => {
      event.preventDefault();
      event.stopPropagation();
    };
    const go = (to: number) => {
      rows.at(to % rows.length)?.focus();
      taken();
    };
    switch (event.key) {
      case "Escape": {
        current?.close();
        anchor.focus();
        event.stopPropagation();
        break;
      }
      case "Tab": {
        current?.close();
        break;
      }
      case "ArrowDown": {
        go(at + 1);
        break;
      }
      case "ArrowUp": {
        go(at === -1 ? -1 : at - 1);
        break;
      }
      case "Home": {
        go(0);
        break;
      }
      case "End": {
        go(-1);
        break;
      }
      case "Enter":
      case " ": {
        (document.activeElement as HTMLElement | null)?.click();
        taken();
        break;
      }
      default: {
        const letter = event.key.toLowerCase();
        const match = rows.findIndex((row) =>
          row.dataset.label?.toLowerCase().startsWith(letter)
        );
        if (letter.length === 1 && match !== -1) {
          go(match);
        }
      }
    }
  });
}

/** Opens our menu at a button, or closes it when it is already open there. */
export function openMenu(
  anchor: HTMLElement,
  entries: Entry[],
  options: Options = {}
) {
  const again = current?.anchor === anchor;
  current?.close();
  if (again) {
    return;
  }
  const menu = document.createElement("div");
  menu.className = "pt-menu";
  menu.setAttribute("role", "menu");
  menu.tabIndex = -1;
  menu.append(
    ...tidy(entries).map((entry) =>
      entry === "-" ? separator() : itemRow(entry)
    )
  );
  document.body.append(menu);
  place(menu, anchor, options);
  anchor.setAttribute("aria-expanded", "true");
  anchor.classList.add("open");
  menu.focus({ preventScroll: true });
  handleKeys(menu, anchor);

  const stop = new AbortController();
  const { signal } = stop;
  const close = () => {
    stop.abort();
    menu.remove();
    anchor.removeAttribute("aria-expanded");
    anchor.classList.remove("open");
    current = undefined;
  };
  current = { anchor, close };
  addEventListener(
    "pointerdown",
    ({ target }) => {
      if (!menu.contains(target as Node) && !anchor.contains(target as Node)) {
        close();
      }
    },
    { capture: true, signal }
  );
  addEventListener("blur", close, { signal });
  addEventListener("resize", close, { signal });
}

const isPlain = (text: unknown): text is string =>
  typeof text === "string" && !/[<&]/.test(text);

/** Proxmox's own menus, such as the one on a right click. */
export function installMenus() {
  onCreate(Ext.menu.Item, {
    before(item) {
      if (isPlain(item.text)) {
        if (DANGER.test(item.text)) {
          addClass(item, "pt-danger");
        }
        item.text = sentence(item.text);
      }
    },
  });
  wrap(Ext.menu.Item, "setText", (stock, text) =>
    stock(isPlain(text) ? sentence(text) : text)
  );
  wrap(Ext.menu.Menu, "showBy", function (stock, anchor: any, at, offset) {
    if (!at?.startsWith("tl-bl")) {
      return stock(anchor, at, offset);
    }
    stock(anchor, at, offset ?? [0, GAP]);
    if (this.el.dom.getBoundingClientRect().right > innerWidth - GAP) {
      this.alignTo(anchor, "tr-br?", offset ?? [0, GAP]);
    }
    return this;
  });
  wrap(Ext.menu.Menu, "beforeShow", function (stock, ...args) {
    if (!this.maxHeight || this.ptMax) {
      this.ptMax = true;
      this.maxHeight = Ext.getBody().getHeight() - 2 * GAP;
    }
    return stock(...args);
  });
}
