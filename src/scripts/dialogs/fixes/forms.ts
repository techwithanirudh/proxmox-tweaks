import { addClass, listOf, onCreate, wrap } from "../../lib/ext.ts";
import { renamed, say } from "../../lib/wording.ts";
import { inset } from "../spacing.ts";

export function fixForms() {
  onCreate(Proxmox.window.Edit, {
    after(win) {
      win.tools?.find((tool: any) => tool.glyph)?.addCls("pt-reset");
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
  onCreate(PVE.FirewallLograteInputPanel, {
    after(panel) {
      const unit = panel.down("[name=unit]");
      const slash = unit?.previousSibling("box");
      if (slash) {
        slash.hide();
        unit.setFieldLabel(say("Per", "/"));
        unit.setMargin("0 0 0 16");
      }
    },
  });
  onCreate(PVE.container.TwoColumnContainer, {
    before: (row) => addClass(row, "pt-two"),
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
