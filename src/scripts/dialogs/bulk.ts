import { onCreate } from "../lib/ext.ts";
import { formRows } from "./form.ts";

const FILTERS = [
  "namefilter",
  "statusfilter",
  "typefilter",
  "poolfilter",
  "hastatefilter",
  "includetagfilter",
  "excludetagfilter",
  "clearBtn",
];

const takeOut = (field: Ext.form.field.Base) => {
  field.ownerCt.remove(field, false);
  field.anchor = undefined;
  field.flex = undefined;
  field.width = undefined;
  field.setMargin(0);
  field.setStyle({ padding: 0 });
};

export function installBulkActions() {
  onCreate(PVE.window.BulkAction, {
    after(win) {
      win.height = 760;
      const form: Ext.form.Panel = win.formPanel;
      const table = win.down("vmselector");
      const box = form.down("#filters");
      const filters = FILTERS.map((id) => box?.down(`#${id}`));
      if (!table || !filters.every(Boolean)) {
        return;
      }
      const lines = form.query("> fieldcontainer");
      const all = lines.flatMap((line) => line.query("> field"));
      const warnings = all.filter((f) => f.itemId === "lxcwarning");
      const fields = all.filter((f) => !warnings.includes(f));
      const force = fields.find((f) => f.name === "force-stop");
      if (force) {
        force.hideLabel = true;
      }
      fields.forEach(takeOut);
      for (const warning of warnings) {
        warning.ownerCt.remove(warning, false);
        warning.flex = undefined;
        warning.setMargin("0 0 16 0");
      }
      for (const line of lines) {
        form.remove(line);
      }
      form.insert(0, [...formRows(fields, []), ...warnings]);

      filters.forEach(takeOut);
      box.removeAll();
      box.setLayout("auto");
      box.add({
        cls: "pt-form-grid pt-filters",
        items: filters,
        layout: "auto",
        xtype: "container",
      });
      table.minHeight = 180;
    },
  });
}
