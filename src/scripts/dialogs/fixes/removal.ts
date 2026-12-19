import { onCreate } from "../../lib/ext.ts";

/** It has its own footer, drawn as a plain container. */
export function fixRemoval() {
  onCreate(Proxmox.window.ConfirmRemoveDialog, {
    after(win) {
      const foot: any = win
        .getDockedItems('container[dock="bottom"]')
        .find((bar: any) => bar.hasCls("x-toolbar-footer"));
      const yes = win.lookupReference("confirmButton");
      const no = win.lookupReference("declineButton");
      if (!foot || !yes) {
        return;
      }
      const sign =
        win.down("component[cls~=x-message-box-icon]") ??
        win.items.first()?.items?.first();
      if (sign?.xtype === "component") {
        sign.hide();
      }
      foot.addCls("pt-dlg-foot");
      for (const button of [yes, no].filter(Boolean)) {
        button.width = undefined;
        button.margin = undefined;
      }
      yes.addCls("pt-dlg-danger pt-dlg-primary");
      if (no) {
        no.addCls("pt-dlg-cancel");
        foot.move(no, 0);
      } else {
        foot.insert(0, {
          cls: "pt-dlg-cancel",
          handler: () => win.close(),
          text: gettext("Cancel"),
          xtype: "button",
        });
      }
      foot.insert(1, { flex: 1, xtype: "component" });
      win.lookupReference("messageCmp").margin = "0 0 16 0";
      const note = win.lookupReference("noteContainer");
      if (note) {
        note.flex = undefined;
        note.down("component").flex = undefined;
      }
    },
  });
}
