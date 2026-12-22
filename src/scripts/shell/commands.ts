import { strip } from "../lib/dom.ts";

/** A toolbar button or menu item, as far as these helpers read it. */
export type Command = Pick<
  Ext.Component,
  "disabled" | "fireEvent" | "hidden" | "isHidden" | "isXType"
> &
  Partial<
    Pick<
      Ext.button.Button,
      "fireHandler" | "handler" | "iconCls" | "menu" | "scope" | "text"
    >
  > & { isMenuItem?: boolean };

export const isShown = (c: Command) => !c.hidden && !c.isHidden?.();

export const press = (c: Command) => {
  if (!c.isMenuItem && c.fireHandler) {
    c.fireHandler();
  } else if (c.handler || !c.isMenuItem) {
    Ext.callback(c.handler, c.scope, [c], 0, c);
  } else {
    c.fireEvent("click", c);
  }
};

export const textOf = (c: { text?: string }) => strip(c.text);

export const menuItems = (button: Command): Command[] =>
  (button?.menu?.items?.items ?? []).filter(
    (item: Command) => item.text && isShown(item)
  );
