import { yes } from "../lib/cells.ts";
import { wrap } from "../lib/ext.ts";
import { say, sentence } from "../lib/wording.ts";

const FOLDERS = {
  lxc: "Containers",
  pool: "Resource pools",
  qemu: "Virtual machines",
};
const GUEST: Record<string, string> = { lxc: "Container", qemu: "VM" };
const GUEST_WIDTHS: Record<string, number> = {
  hastate: 112,
  node: 88,
  pool: 80,
  status: 88,
  type: 104,
  vmid: 64,
};

/** The table to choose guests from, in backup jobs and bulk actions. */
function dressGuestSelector() {
  for (const column of PVE.form.VMSelector.prototype.columnsDeclaration) {
    const width = GUEST_WIDTHS[column.dataIndex];
    if (width) {
      column.width = width;
      column.flex = undefined;
    }
    if (column.dataIndex === "name") {
      column.flex = 2;
    }
    if (column.dataIndex === "type") {
      const { renderer } = column;
      column.renderer = (type: string) =>
        say(GUEST[type], renderer(type)) ?? "";
    }
  }
}

/** Words and columns that Proxmox keeps on its classes. */
export function installNames() {
  const folders = PVE.tree.ResourceTree.typeDefaults;
  for (const [type, name] of Object.entries(FOLDERS)) {
    folders[type].text = say(name, folders[type].text);
  }
  const gateway = PVE.sdn.DhcpTree?.prototype.columns.find(
    (column: any) => column.dataIndex === "gateway"
  );
  if (gateway) {
    gateway.renderer = (on: unknown) => (on ? yes(on) : "–");
  }
  dressGuestSelector();
  const menu: any = Ext.grid.header.Container.prototype;
  for (const item of ["sortAscText", "sortDescText", "columnsText"]) {
    menu[item] = sentence(menu[item]);
  }
  Proxmox.Utils.renderEnabledIcon = (on: unknown) => yes(!!on && on !== "0");
}

/** Our columns differ, so what the user changes in them is saved apart from Proxmox's. */
export function installSavedColumns() {
  for (const method of ["get", "set", "clear"]) {
    wrap(Ext.state.Manager as any, method, (stock, id, ...rest) =>
      stock(/^(grid|tree|pve-grid)-/.test(id) ? `pt-${id}` : id, ...rest)
    );
  }
}
