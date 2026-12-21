import { strip } from "../lib/dom.ts";
import { sentence } from "../lib/wording.ts";

const isField = (item?: Ext.Component) =>
  item?.isXType("field") || item?.isXType("fieldcontainer");

type Choices = Required<
  Pick<Ext.form.field.ComboBox, "displayField" | "store">
>;

function renameChoices({ displayField, store }: Choices) {
  store.each((record: Ext.data.Model) => {
    const text = String(record.get(displayField));
    if (sentence(text) !== text) {
      record.set(displayField, sentence(text), { silent: true });
    }
  });
}

export function labelFields(toolbar: Ext.toolbar.Toolbar) {
  const items = [...toolbar.items.items];
  for (const [i, item] of items.entries()) {
    const text = strip(item.text || item.html || item.autoEl?.cn);
    if (item.xtype === "box" && text && isField(items[i + 1])) {
      items[i + 1].fieldLabel = text.replace(/:$/, "");
      item.addCls("pt-gone");
    }
    if (item.isButton && item.text) {
      item.setText(sentence(strip(item.text)));
    }
  }
  for (const field of toolbar.query("field,fieldcontainer")) {
    if (field.fieldLabel) {
      field.setFieldLabel(sentence(strip(field.fieldLabel)));
    }
    if (field.store?.isStore) {
      renameChoices(field);
    }
  }
}
