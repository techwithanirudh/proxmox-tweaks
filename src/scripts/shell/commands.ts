import { strip } from "../lib/dom.ts";

/** Proxmox's own buttons and menu items. Ours press these, so every action stays Proxmox's. */
export const isShown = (c: any) => !c.hidden && !c.isHidden?.();

export const press = (c: any) => {
  if (!c.isMenuItem && c.fireHandler) {
    c.fireHandler();
  } else if (c.handler || !c.isMenuItem) {
    Ext.callback(c.handler, c.scope, [c], 0, c);
  } else {
    c.fireEvent("click", c);
  }
};

export const textOf = (c: any) => strip(c.text);

export const menuItems = (button: any): any[] =>
  (button?.menu?.items?.items ?? []).filter(
    (item: any) => item.text && isShown(item)
  );
