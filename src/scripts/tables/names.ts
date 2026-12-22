import { yes } from "../lib/cells.ts";
import { wrap } from "../lib/ext.ts";
import type { Config } from "../lib/ext.ts";
import { say, sentence } from "../lib/wording.ts";

const FOLDERS = {
  lxc: "Containers",
  pool: "Resource pools",
  qemu: "Virtual machines",
};
const GUEST: Record<string, string> = { lxc: "Container", qemu: "VM" };
const GUEST_COLUMNS: Record<string, Config> = {
  hastate: { flex: undefined, width: 112 },
  name: { flex: 2 },
  node: { width: 88 },
  pool: { width: 80 },
  status: { width: 88 },
  type: { width: 104 },
  vmid: { width: 64 },
};

function dressGuestSelector() {
  for (const column of PVE.form.VMSelector.prototype.columnsDeclaration) {
    const { dataIndex, renderer } = column;
    Object.assign(column, GUEST_COLUMNS[dataIndex]);
    if (dataIndex === "type") {
      column.renderer = (type: string) =>
        say(GUEST[type], renderer(type)) ?? "";
    }
  }
}

export function installNames() {
  const folders = PVE.tree.ResourceTree.typeDefaults;
  for (const [type, name] of Object.entries(FOLDERS)) {
    folders[type].text = say(name, folders[type].text);
  }
  const gateway = PVE.sdn.DhcpTree?.prototype.columns.find(
    (column: Config) => column.dataIndex === "gateway"
  );
  if (gateway) {
    gateway.renderer = (on: unknown) => (on ? yes(on) : "–");
  }
  dressGuestSelector();
  const menu = Ext.grid.header.Container.prototype;
  for (const item of ["sortAscText", "sortDescText", "columnsText"] as const) {
    // Ext sets all three on the prototype.
    menu[item] = sentence(menu[item] as string);
  }
  Proxmox.Utils.renderEnabledIcon = (on: unknown) => yes(!!on && on !== "0");
}

export function installSavedColumns() {
  for (const method of ["get", "set", "clear"] as const) {
    wrap(Ext.state.Manager, method, (stock, id, ...rest) =>
      stock(/^(grid|tree|pve-grid)-/.test(id) ? `pt-${id}` : id, ...rest)
    );
  }
}
