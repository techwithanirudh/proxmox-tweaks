import { addClass, onCreate, wrap } from "../../lib/ext.ts";
import { sentence } from "../../lib/wording.ts";

export function fixGuests() {
  onCreate(PVE.qemu.OSPanel, {
    after(panel) {
      panel.items.each((half: any, i: number) => {
        half.padding = i ? "0 0 0 8" : "0 8 0 0";
      });
      for (const text of panel.query("displayfield")) {
        if (/:$/.test(text.value)) {
          text.setValue(text.value.slice(0, -1));
        }
      }
    },
  });
  for (const cls of [PVE.qemu.MultiHDPanel, PVE.lxc.MultiMPPanel]) {
    wrap(cls, "add", (stock, item, ...rest) => {
      if (item && !item.isComponent && item.itemId) {
        item.padding = "0 0 0 16";
      }
      return stock(item, ...rest);
    });
  }
  onCreate(PVE.form.DiskStorageSelector, {
    before(selector) {
      selector.defaults = { ...selector.defaults, margin: "0 0 20 0" };
      addClass(selector, "pt-stack");
    },
  });
  onCreate(PVE.qemu.BootOrderPanel, {
    after(panel) {
      const note = panel.down("component[html]");
      if (note) {
        note.margin = "8 0 18 0";
      }
    },
  });
  onCreate(PVE.form.VMCPUFlagSelector, {
    before(grid) {
      const everyFlag = !grid.getRestrictToVMFlags();
      const withTip = (text: string, cell: any) => {
        const safe = Ext.htmlEncode(text ?? "");
        if (text) {
          cell.tdAttr = `data-qtip="${Ext.htmlEncode(safe)}"`;
        }
        return safe;
      };
      const changes: Record<string, object> = {
        description: { renderer: withTip, tdCls: "pt-clamp" },
        name: { width: everyFlag ? 144 : 120 },
        state: { width: 216 },
        "supported-on": { flex: undefined, text: "Nodes", width: 84 },
      };
      grid.height = everyFlag ? 390 : 236;
      grid.columns = grid.columns.map((column: any) => ({
        ...column,
        ...changes[column.dataIndex],
      }));
    },
  });
  onCreate(Ext.form.Label, {
    before(label: any) {
      if ((label.reference ?? label.itemId) === "cpuFlagsLabel") {
        label.text = sentence(label.text.replace(/:$/, ""));
        addClass(label, "pt-label");
      }
    },
  });
  onCreate(PVE.dc.CPUTypeEdit, {
    before(win) {
      win.height = 790;
    },
  });
  onCreate(PVE.GuestStop, {
    after(win) {
      const box = win.promptContainer.down("checkbox");
      if (box) {
        box.padding = undefined;
        box.margin = "12 0 0 0";
      }
    },
  });
}
