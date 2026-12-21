import { wrap } from "../lib/ext.ts";
import { offCard } from "./empty.ts";
import { tableOf } from "./state.ts";

const isOff = (cls: unknown) =>
  Ext.Array.from<unknown>(cls).includes("pve-static-mask");

/** The grid around a grid view, once it has one. */
type Owner = Partial<Pick<Ext.panel.Table, "floating" | "mask">> | undefined;

export function installOffTables() {
  const stopped = new WeakMap<object, Ext.button.Button[]>();
  wrap(Ext.panel.Table, "mask", function (stock, message, cls, ...rest) {
    const table = tableOf(this);
    if (!isOff(cls) || this.floating || this.up("window")) {
      return stock(message, cls, ...rest);
    }
    if (table.off) {
      return;
    }
    table.off = offCard(this, message);
    const buttons = this.query("toolbar button").filter(
      (b: Ext.button.Button) => !b.disabled
    );
    for (const button of buttons) {
      button.disable();
    }
    stopped.set(this, buttons);
    table.refit?.();
  });
  wrap(Ext.panel.Table, "unmask", function (stock, ...args) {
    const table = tableOf(this);
    if (table.off) {
      table.off = undefined;
      for (const button of stopped.get(this) ?? []) {
        button.enable();
      }
      table.refit?.();
    }
    return stock(...args);
  });

  // Cloud-init greys out the rows rather than the table.
  wrap(Ext.view.Table, "mask", function (stock, message, cls, ...rest) {
    const grid: Owner = this.ownerCt;
    return isOff(cls) && grid?.mask && !grid.floating
      ? grid.mask(message, cls)
      : stock(message, cls, ...rest);
  });
  wrap(Ext.view.Table, "unmask", function (stock, ...args) {
    if (this.ownerCt && tableOf(this.ownerCt).off) {
      this.ownerCt.unmask();
    }
    return stock(...args);
  });
}
