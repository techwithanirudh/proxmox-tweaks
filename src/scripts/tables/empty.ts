import { esc, icon, strip } from "../lib/dom.ts";
import { wrap } from "../lib/ext.ts";
import { say, sentence } from "../lib/wording.ts";
import { tableOf } from "./state.ts";

export type Card = [icon: string, title: string, note?: string];

/** What a table says when it has no rows. */
const EMPTY: Record<string, Card> = {
  pveReplicaView: [
    "ph:arrows-left-right",
    "No replication jobs",
    "Replication copies this guest to another node. It needs a cluster and ZFS storage.",
  ],
  pveFirewallRules: [
    "ph:shield",
    "No rules yet",
    "Traffic follows the default policy until you add one.",
  ],
  pveDcBackupView: [
    "ph:clock-clockwise",
    "No backup jobs",
    "Add a job to back up guests on a schedule.",
  ],
  pveBackupView: [
    "ph:file",
    "No backups yet",
    "Back up now, or add a schedule under Datacenter.",
  ],
  pveCiPanel: [
    "ph:cloud",
    "No cloud-init drive",
    "Add a CloudInit drive under Hardware to set these options.",
  ],
  pveSDNSubnetView: [
    "ph:tree-structure",
    "No subnets",
    "Select a VNet to see its subnets.",
  ],
  pveSDNVnetACLView: [
    "ph:user",
    "No permissions",
    "Select a VNet to see who can use it.",
  ],
  pveSDNZoneBridgePortsPanel: [
    "ph:arrows-left-right",
    "No ports",
    "Select a bridge to see what is connected to it.",
  ],
  pveIPSetGrid: [
    "ph:tray",
    "No entries",
    "Select an IP set to see its addresses.",
  ],
  pveSDNPrefixListEntriesView: [
    "ph:tray",
    "No entries",
    "Select a prefix list to see its entries.",
  ],
  pveFirewallAliases: [
    "ph:tag",
    "No aliases",
    "An alias gives an address or network a name to use in rules.",
  ],
  pveIPSetList: [
    "ph:tray",
    "No IP sets",
    "An IP set groups addresses to use in rules.",
  ],
  pveSecurityGroupList: [
    "ph:shield",
    "No security groups",
    "A group holds rules to reuse on many guests.",
  ],
  pveACLView: [
    "ph:user",
    "No permissions",
    "Add one to give a user or group access.",
  ],
  pveDirectoryList: [
    "ph:folder",
    "No directories",
    "Create one to store files on an unused disk.",
  ],
  pveACMEView: [
    "ph:key",
    "No domains",
    "Add an ACME account and a domain to get a trusted certificate.",
  ],
  pveSDNControllerView: [
    "ph:tree-structure",
    "No controllers",
    "Only EVPN zones need one, to share routes between nodes.",
  ],
  pveSDNDnsView: [
    "ph:tree-structure",
    "No DNS servers",
    "Add a PowerDNS server to register guest names.",
  ],
  pveSDNPrefixListView: [
    "ph:tray",
    "No prefix lists",
    "Add one to filter routes by network.",
  ],
  pveDcPCIMapView: [
    "ph:cpu",
    "No PCI mappings",
    "A mapping gives a device one name on every node, so guests can move.",
  ],
  pveDcUSBMapView: [
    "ph:usb",
    "No USB mappings",
    "A mapping gives a device one name on every node, so guests can move.",
  ],
  pveDcDirMapView: [
    "ph:folder",
    "No directory mappings",
    "A mapping shares a folder of the node with VMs through Virtiofs.",
  ],
  vmselector: [
    "ph:cube",
    "No guests match",
    "Change the search or the filters to see more.",
  ],
  pveZFSList: [
    "ph:hard-drives",
    "No ZFS pools",
    "Create one from unused disks.",
  ],
  pveLVMThinList: [
    "ph:hard-drives",
    "No thin pools",
    "Create one on an unused disk.",
  ],
  pmxTfaView: [
    "ph:key",
    "No second factors",
    "Add one to ask for more than a password at sign-in.",
  ],
  proxmoxNodeAPT: [
    "ph:check-circle",
    "Everything is up to date",
    "Refresh to check again.",
  ],
};

const FILES: Record<string, Card> = {
  iso: ["ph:disc", "No ISO images", "Upload one, or download it from a URL."],
  vztmpl: [
    "ph:file",
    "No templates",
    "Pick one under Templates, or upload your own.",
  ],
  import: [
    "ph:file",
    "Nothing to import",
    "Upload a disk image or an appliance file.",
  ],
};

const REPLICATE_ALL: Card = [
  "ph:arrows-left-right",
  "No replication jobs",
  "Replication copies guests to other nodes. It needs a cluster and ZFS storage.",
];

export const card = ([ico, title, note]: Card, cls = "") =>
  `<div class="pt-empty-card ${cls}">${icon(ico, 40)}<div><h2>${esc(title)}</h2>${note ? `<p>${esc(note)}</p>` : ""}</div></div>`;

/** "No security groups" for a table called "Security Groups". */
function nothingIn(grid: any) {
  const name = sentence(strip(grid.title));
  if (!name) {
    return say("Nothing here yet", gettext("None"));
  }
  const lower = /^[A-Z][a-z]/.test(name)
    ? name[0].toLowerCase() + name.slice(1)
    : name;
  return say(`No ${lower}`, gettext("None"));
}

export function cardFor(grid: any): Card {
  const ours = EMPTY[grid.xtype] ?? FILES[grid.content];
  if (grid.xtype === "pveReplicaView" && !grid.pveSelNode?.data.vmid) {
    return REPLICATE_ALL;
  }
  if (ours) {
    return ours;
  }
  const stock = grid.emptyText || grid.viewConfig?.emptyText;
  const words = strip(stock || nothingIn(grid)).replace(/\.$/, "");
  return ["ph:tray", sentence(words).replace(/ configured$/, "")];
}

/** What a greyed out table says in place of Proxmox's message. */
export const offCard = (grid: any, message: unknown): Card =>
  EMPTY[grid.xtype] ?? ["ph:info", strip(message)];

/** Ext shows the card by itself when it has an answer without rows. */
export function setEmptyText(grid: any, html: string) {
  grid.emptyText = html;
  grid.viewConfig = {
    ...grid.viewConfig,
    deferEmptyText: true,
    emptyText: html,
  };
}

/** Some tables change their empty text later, such as "No updates" after "Loading". */
export function installEmptyText() {
  const first = new WeakMap<object, { card: Card; text: string }>();
  wrap(Ext.panel.Table, "setEmptyText", function (stock, text) {
    const table = tableOf(this);
    if (!table.card || (this as any).floating) {
      return stock(text);
    }
    const start = first.get(this) ?? { card: table.card, text };
    first.set(this, start);
    table.card =
      text === start.text
        ? start.card
        : ["ph:tray", strip(text).replace(/\.$/, "")];
    return stock(card(table.card));
  });
}
