import { named, strong } from "../lib/cells.ts";
import { esc, strip } from "../lib/dom.ts";
import type { Config } from "../lib/ext.ts";
import { say, sentence } from "../lib/wording.ts";

type Renderer = (...args: unknown[]) => unknown;
/** What Ext hands a renderer: the value, the cell's meta, then the record. */
type Row = [
  value: unknown,
  meta: object,
  record?: Ext.data.Model,
  ...rest: unknown[],
];

const HARDWARE: [key: RegExp, icon: string][] = [
  [/^memory/, "ph:database"],
  [/^(sockets|cpu|machine|vga-)/, "ph:gear-six"],
  [/^bios/, "ph:cube"],
  [/^vga/, "ph:desktop"],
  [/^scsihw/, "ph:hard-drives"],
  [/^(net|hostpci)/, "ph:arrows-left-right"],
  [/^serial/, "ph:terminal-window"],
  [
    /^(scsi|virtio|sata|ide|efidisk|tpmstate|unused|rootfs|mp|swap|virtiofs)/,
    "ph:hard-drive",
  ],
  [/^usb/, "ph:usb"],
  [/^audio/, "ph:speaker-high"],
];
const WORDING: Record<string, string> = {
  "Default (Disabled)": "Default (disabled)",
  "Default (Enabled for Windows)": "Default (enabled for Windows)",
  "Default (Enabled)": "Default (enabled)",
  "No Overrides": "No overrides",
  "No Registered Tags": "No registered tags",
  none: "None",
  now: "Now",
  "order=any": "Any",
};

const iconFor = (key: string, name: string) =>
  /cloudinit/i.test(name)
    ? "ph:cloud"
    : (HARDWARE.find(([pattern]) => pattern.test(key))?.[1] ?? "ph:gear-six");

export const isKeyValue = (columns: unknown) =>
  Array.isArray(columns) &&
  columns.length === 2 &&
  columns[0].dataIndex === "key" &&
  columns[1].dataIndex === "value";

export function dressKeyValue(grid: Ext.panel.Table) {
  const [key, value]: Config[] = grid.columns;
  const hardware = /HardwareView|RessourceView/.test(grid.$className);
  const draw = (
    renderer: string | Renderer | undefined,
    scope: Config | undefined,
    args: unknown[]
  ): string => {
    const fn =
      typeof renderer === "string"
        ? ((grid as Config)[renderer] ?? scope?.[renderer])
        : renderer;
    return fn?.apply(grid, args) ?? esc(args[0]);
  };
  const stock = { key: key.renderer, value: value.renderer };
  delete key.flex;
  key.width = 256;
  key.renderer = function (this: Config, ...args: Row) {
    const name = sentence(strip(draw(stock.key, this, args)));
    return hardware
      ? named(iconFor(args[2]?.data.key, name), name)
      : strong(name);
  };
  value.flex = 1;
  value.renderer = function (this: Config, ...args: Row) {
    const text = String(draw(stock.value, this, args) ?? "").replaceAll(
      /\b1 (socket|core)s\b/g,
      "1 $1"
    );
    const none = hardware ? "" : say("None", Proxmox.Utils.noneText);
    const shown = text || none;
    return `<span class="pt-sub">${WORDING[shown] ? say(WORDING[shown], shown) : shown}</span>`;
  };
}
