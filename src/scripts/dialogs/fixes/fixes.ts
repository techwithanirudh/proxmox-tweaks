import { fixBackup } from "./backup.ts";
import { fixCeph } from "./ceph.ts";
import { fixForms } from "./forms.ts";
import { fixGuests } from "./guests.ts";
import { fixNodes } from "./nodes.ts";
import { fixRemoval } from "./removal.ts";
import { fixTasks } from "./tasks.ts";

export function installFixes() {
  fixForms();
  fixBackup();
  fixGuests();
  fixNodes();
  fixTasks();
  fixCeph();
  fixRemoval();
}
