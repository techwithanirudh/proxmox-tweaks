import { onCreate, wrap } from "../../lib/ext.ts";
import { say, sentence } from "../../lib/wording.ts";

export function fixTasks() {
  onCreate(Proxmox.window.TaskProgress, {
    after(win) {
      wrap(win.down("progressbar"), "updateText", function (stock, text) {
        const done = text === "Done!";
        if (done) {
          this.updateProgress(1, undefined, false);
        }
        const label = done ? say("Done", text) : text;
        return stock(label && sentence(label).replace(/\.\.\.$/, "…"));
      });
    },
  });
  onCreate(Proxmox.window.TaskViewer, {
    after(win) {
      const tabs = win.down("tabpanel");
      tabs.getTabBar().removeCls("pt-gap");
      const [stop, download] = tabs
        .down("proxmoxLogView")
        .query("toolbar > button");
      if (!download) {
        return;
      }
      tabs.addDocked({
        cls: "pt-tab-actions",
        dock: "top",
        height: 16,
        items: [stop, download],
        xtype: "toolbar",
      });
      tabs.items.each((tab: Ext.panel.Panel) =>
        tab.getDockedItems("toolbar").forEach((bar) => bar.hide())
      );
    },
  });
}
