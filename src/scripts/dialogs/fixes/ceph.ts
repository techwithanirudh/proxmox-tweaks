import { esc, icon, strip } from "../../lib/dom.ts";
import { onCreate, wrap } from "../../lib/ext.ts";

export function fixCeph() {
  if (PVE.ceph?.Install) {
    PVE.ceph.Install.prototype.width = 420;
  }
  onCreate(PVE.ceph?.Install, {
    after(win) {
      wrap(win.items.getAt(0), "setHtml", (stock, html) => {
        const [first, ...rest] = strip(html.replace("<br>", " ")).split(
          /(?<=[.?!。]) */
        );
        return stock(
          `${icon("ph:hard-drives", 40)}<h2>${esc(first.replace(/\.$/, ""))}</h2><p>${esc(rest.join(" "))}</p>`
        );
      });
    },
  });
  // Proxmox centers it on the table it covers, and an empty table of ours is short.
  wrap(PVE.ceph?.Install, "center", function () {
    const page = Ext.getCmp("content").items.getAt(0)?.body;
    if (page && this.el) {
      this.alignTo(page, "c-c");
    }
    return this;
  });
  onCreate(PVE.CephSetFlags, {
    after(win) {
      const [, name, about] = win.down("#flaggrid").getColumns();
      name.setWidth(140);
      about.tdCls = "x-wrap-cell";
    },
  });
}
