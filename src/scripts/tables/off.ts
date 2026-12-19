import { wrap } from "../lib/ext.ts";
import { offCard } from "./empty.ts";
import { tableOf } from "./state.ts";

const isOff = (cls: unknown) =>
  Ext.Array.from<any>(cls).includes("pve-static-mask");

/**
 * Proxmox greys out a table that can't be used, with a message over it, such as replication without
 * a cluster. We show a card instead and turn its buttons off.
 */
export function installOffTables() {
  const stopped = new WeakMap<object, any[]>();
  wrap(Ext.panel.Table as any, "mask", function (stock, message, cls, ...rest) {
    const table = tableOf(this);
    if (!isOff(cls) || this.floating || this.up("window")) {
      return stock(message, cls, ...rest);
    }
    if (table.off) {
      return;
    }
    table.off = offCard(this, message);
    const buttons = this.query("toolbar button").filter(
      (b: any) => !b.disabled
    );
    for (const button of buttons) {
      button.disable();
    }
    stopped.set(this, buttons);
    table.refit?.();
  });
  wrap(Ext.panel.Table as any, "unmask", function (stock, ...args) {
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
  wrap(Ext.view.Table as any, "mask", function (stock, message, cls, ...rest) {
    const grid = this.ownerCt;
    return isOff(cls) && grid?.mask && !grid.floating
      ? grid.mask(message, cls)
      : stock(message, cls, ...rest);
  });
  wrap(Ext.view.Table as any, "unmask", function (stock, ...args) {
    if (this.ownerCt && tableOf(this.ownerCt).off) {
      this.ownerCt.unmask();
    }
    return stock(...args);
  });
}
