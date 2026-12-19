import { fixBackup } from "./backup.ts";
import { fixCeph } from "./ceph.ts";
import { fixForms } from "./forms.ts";
import { fixGuests } from "./guests.ts";
import { fixNodes } from "./nodes.ts";
import { fixRemoval } from "./removal.ts";
import { fixTasks } from "./tasks.ts";

/** Changes that only one Proxmox window or form part needs, by where it is used. */
export function installFixes() {
  fixForms();
  fixBackup();
  fixGuests();
  fixNodes();
  fixTasks();
  fixCeph();
  fixRemoval();
}
