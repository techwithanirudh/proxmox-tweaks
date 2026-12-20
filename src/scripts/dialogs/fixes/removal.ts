import { onCreate } from "../../lib/ext.ts";

export function fixRemoval() {
  onCreate(Proxmox.window.ConfirmRemoveDialog, {
    after(win: any) {
      win.items.first().items.first().hide();
      win.lookupReference("messageCmp").margin = "0 0 16 0";
      const note = win.lookupReference("noteContainer");
      if (note) {
        note.flex = undefined;
        note.down("component").flex = undefined;
      }
    },
  });
}
