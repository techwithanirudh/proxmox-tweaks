import { block, icon, on, strip, whenRendered } from "../lib/dom.ts";
import { isCheckbox } from "../lib/ext.ts";
import { sentence } from "../lib/wording.ts";
import { menuItems, press, textOf } from "../shell/commands.ts";
import { openMenu } from "../shell/menu.ts";
import type { MenuItem } from "../shell/menu.ts";
import { isRemove } from "./controls.ts";

const MENU_NAMES: Record<string, string> = { In: "Mark in", Out: "Mark out" };

/** The same control as an entry of the menu beside the title. */
function menuEntries(item: any): MenuItem[] {
  if (item.menu) {
    return menuItems(item).map((entry) => ({
      danger: isRemove(entry),
      label: sentence(textOf(entry)),
      off: item.disabled || entry.disabled,
      run: () => press(entry),
    }));
  }
  if (item.isButton) {
    const name = textOf(item);
    return [
      {
        danger: isRemove(item),
        label: MENU_NAMES[name] ?? (name || "Action"),
        off: item.disabled,
        run: () => press(item),
      },
    ];
  }
  if (isCheckbox(item)) {
    return [
      {
        label: sentence(strip(item.boxLabel || item.fieldLabel)),
        on: item.getValue(),
        run: () => item.setValue(!item.getValue()),
      },
    ];
  }
  return [
    {
      label: "Filter by name",
      run: () => {
        item.removeCls("pt-gone");
        item.focus();
      },
    },
  ];
}

export interface Hidden {
  item: any;
  /** Proxmox had a line or a gap before it. */
  apart: boolean;
}

function moreMenu(hidden: Hidden[], consoles: any[]): (MenuItem | "-")[] {
  const entries = hidden
    .filter(({ item }) => !item.hidden)
    .flatMap(({ item, apart }) => [
      ...(apart ? (["-"] as const) : []),
      ...menuEntries(item),
    ])
    .flatMap((entry) =>
      entry !== "-" && entry.danger ? (["-", entry] as const) : [entry]
    );
  const viewers = consoles.flatMap((button) =>
    menuItems(button).map((item) => ({
      label: `${textOf(button)} with ${textOf(item)}`,
      off: item.disabled,
      run: () => press(item),
    }))
  );
  return [...entries, ...viewers];
}

export function moreButton(hidden: Hidden[], consoles: any[]) {
  const more = block(
    "pt-page-more",
    `<button type="button" class="pt-btn square" aria-label="More actions" data-qtip="More actions">${icon("ph:dots-three-bold", 14)}</button>`
  );
  whenRendered(more, () =>
    on(more.el.dom.firstElementChild, "click", ({ currentTarget }) =>
      openMenu(currentTarget, moreMenu(hidden, consoles), { align: "end" })
    )
  );
  return more;
}
