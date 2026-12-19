import { listOf, onCreate, wrap } from "../../lib/ext.ts";
import { renamed } from "../../lib/wording.ts";
import { inset } from "../spacing.ts";

export function fixForms() {
  onCreate(Proxmox.window.Edit, {
    after(win) {
      for (const tool of win.tools ?? []) {
        const glyph = tool.glyph?.glyphConfig ?? tool.glyph?.character;
        if (
          tool.isComponent &&
          /f0e2|61666|\uF0E2/i.test(String(glyph ?? tool.glyph ?? ""))
        ) {
          tool.addCls("pt-reset");
        }
      }
      const form = win.formPanel;
      const advanced = !!win.down("#advancedcb");
      const bottom = win.query("*").some((part: any) => part.height === "100%")
        ? 18
        : 0;
      form.bodyPadding = inset(advanced ? 31 : bottom);
      for (const panel of form.query("inputpanel")) {
        panel.bodyPadding = 0;
      }
    },
    before(win) {
      win.bodyPadding = 0;
      for (const item of listOf(win.items)) {
        if (item.xtype === "tabpanel" && item.bodyPadding === 10) {
          item.bodyPadding = "20 0 0 0";
        }
      }
      if (!win.width || Number(win.width) <= 620) {
        win.width = 576;
      }
    },
  });
  onCreate(Ext.tab.Panel, {
    before(tabs) {
      if (tabs.plain && tabs.bodyPadding === 10) {
        tabs.bodyPadding = "20 0 0 0";
      }
    },
  });
  onCreate(Ext.toolbar.TextItem, {
    before(item) {
      if (item.text === `${gettext("Search")}:`) {
        item.hidden = true;
      }
    },
  });
  wrap(Ext.toolbar.TextItem, "setText", (stock, text) => stock(renamed(text)));
  Ext.selection.CheckboxModel.prototype.headerWidth = 40;
}
