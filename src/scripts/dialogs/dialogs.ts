import { installBulkActions } from "./bulk.ts";
import { installFields } from "./fields.ts";
import { installFixes } from "./fixes/fixes.ts";
import { installMessageBox } from "./message-box.ts";
import { installWindows } from "./window.ts";
import { installWizards } from "./wizard.ts";

export function installDialogs() {
  installWindows();
  installFields();
  installWizards();
  installBulkActions();
  installFixes();
  installMessageBox();
}
