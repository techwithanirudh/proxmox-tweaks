import { esc, icon } from "../lib/dom.ts";
import { addClass, onCreate, wrap } from "../lib/ext.ts";
import type { Config } from "../lib/ext.ts";
import { sentence } from "../lib/wording.ts";

export interface MenuItem {
  label: string;
  icon?: string;
  on?: boolean;
  off?: boolean;
  danger?: boolean;
  run?: () => void;
}
type Entry = MenuItem | "-";
interface Options {
  align?: "start" | "end";
  side?: "top" | "bottom";
  fill?: boolean;
}

const GAP = 8;
const DANGER = /^(Stop|Remove|Destroy|Delete|Wipe Disk)$/;

// Ext closes a menu on mousedown, so the click that ends a press on its button must not open it again.
let pressed: Node | null = null;
let swallow: HTMLElement | undefined;

const tidy = (entries: Entry[]) =>
  entries.filter(
    (entry, i, all) =>
      entry !== "-" || (i > 0 && i < all.length - 1 && all[i - 1] !== "-")
  );

function menuItem(item: MenuItem): Config {
  const glyph = item.on ? "ph:check" : item.icon;
  return {
    cls: item.danger ? "pt-danger" : "",
    disabled: item.off,
    handler: () => item.run?.(),
    iconAlign: item.on ? "right" : "left",
    iconCls: glyph && "pt-svg",
    listeners: {
      render: ({ iconEl }: Ext.menu.Item) =>
        iconEl?.setHtml(icon(glyph as string)),
    },
    text: esc(item.label),
  };
}

const innerWidthOf = (row: HTMLElement) => {
  const { paddingLeft, paddingRight } = getComputedStyle(row);
  return (
    row.clientWidth -
    Number.parseFloat(paddingLeft) -
    Number.parseFloat(paddingRight)
  );
};

export function openMenu(
  anchor: HTMLElement,
  entries: Entry[],
  { align = "start", side = "bottom", fill }: Options = {}
) {
  if (swallow === anchor) {
    swallow = undefined;
    return;
  }
  const mark = (open: boolean) => {
    anchor.classList.toggle("open", open);
    anchor.ariaExpanded = open ? "true" : null;
  };
  const byKeyboard = document.documentElement.classList.contains("pt-keys");
  const menu = Ext.create("Ext.menu.Menu", {
    autoFocus: byKeyboard,
    initDefaultFocusable: () => null, // or Ext lights up the first row as soon as the menu has the focus
    items: tidy(entries).map((entry) =>
      entry === "-" ? entry : menuItem(entry)
    ),
    listeners: {
      hide: () => {
        swallow = pressed && anchor.contains(pressed) ? anchor : undefined;
        mark(false);
        Ext.defer(() => menu.destroy(), 1);
      },
    },
    minWidth: 132,
    userCls: "pt-menu",
    width: fill ? innerWidthOf(anchor.parentElement as HTMLElement) : undefined,
  });
  const edge = align === "end" ? "r" : "l";
  menu.showBy(
    anchor,
    side === "top" ? `b${edge}-t${edge}?` : `t${edge}-b${edge}?`,
    [0, side === "top" ? -GAP : GAP]
  );
  mark(true);
  if (!byKeyboard) {
    menu.el.dom.focus({ preventScroll: true });
  }
}

const isPlain = (text: unknown): text is string =>
  typeof text === "string" && !/[<&]/.test(text);

export function installMenus() {
  window.addEventListener("blur", () => Ext.menu.Manager.hideAll());
  document.addEventListener(
    "pointerdown",
    ({ button, target }) => {
      pressed = button === 0 ? (target as Node) : null;
    },
    true
  );
  document.addEventListener(
    "click",
    ({ target }) => {
      if (!swallow?.contains(target as Node)) {
        swallow = undefined;
      }
      pressed = null;
    },
    true
  );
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
  wrap(Ext.menu.Menu, "showBy", function (stock, anchor, at, offset) {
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
