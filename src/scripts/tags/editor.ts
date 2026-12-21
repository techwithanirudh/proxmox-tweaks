import { addClass, listOf, onCreate } from "../lib/ext.ts";
import { say } from "../lib/wording.ts";

function asField(tags: PVE.panel.TagEditContainer) {
  tags.addCls("pt-tag-box");
  tags.lookupReference("noTagsField")?.setHtml("");
  const add = tags.down("button[handler=addTagClick]");
  if (add) {
    add.setText(say("Add tag", gettext("Add Tag")));
    add.setTooltip("");
    add.setMargin(0);
    add.addCls("pt-tag-add");
  }
}

export function installTags() {
  onCreate(PVE.form.TagFieldSet, {
    after: (set) => asField(set.down("pveTagEditContainer")),
    before(set) {
      set.padding = 0;
      set.border = false;
      addClass(set, "pt-tag-field");
      set.items = listOf(set.items).map((item) => ({
        ...item,
        layout: "auto",
        scrollable: false,
      }));
    },
  });
}

export function editTags(stock: PVE.panel.TagEditContainer) {
  const list = (c: PVE.panel.TagEditContainer) =>
    c.getTags().filter(Boolean).join(",");
  const before = list(stock);
  const tags = Ext.create("PVE.panel.TagEditContainer", {
    tags: before,
    editOnly: true,
    layout: "auto",
    userCls: "proxmox-tags-full",
  });
  asField(tags);
  const save = () => {
    const now = list(tags);
    win.close();
    if (now !== before) {
      stock.fireEvent("change", now);
    }
  };
  const win: Ext.window.Window = Ext.create("Ext.window.Window", {
    title: say("Edit tags", gettext("Edit Tags")),
    modal: true,
    width: 460,
    items: [tags],
    buttons: [
      { text: gettext("Cancel"), handler: () => win.close() },
      { text: gettext("OK"), handler: save },
    ],
  });
  win.show();
  win.el.dom.addEventListener(
    "keydown",
    (e: KeyboardEvent & { target: HTMLElement }) => {
      if (e.key === "Enter" && e.target.isContentEditable) {
        e.preventDefault();
        e.stopPropagation();
        save();
      }
    },
    true
  );
}
