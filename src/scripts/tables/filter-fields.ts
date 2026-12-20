import { strip } from "../lib/dom.ts";
import { sentence } from "../lib/wording.ts";

const isField = (item: any) =>
  item?.isXType("field") || item?.isXType("fieldcontainer");

function renameChoices({ displayField, store }: any) {
  store.each((record: any) => {
    const text = String(record.get(displayField));
    if (sentence(text) !== text) {
      record.set(displayField, sentence(text), { silent: true });
    }
  });
}

export function labelFields(toolbar: any) {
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
