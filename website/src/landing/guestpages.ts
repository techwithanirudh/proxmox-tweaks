import type { Resource } from "./data";
import type { Page } from "./pagedata";

interface Guest {
  cores: number;
  memory: string;
  swap: string;
  disk: string;
  ip: string;
  mac: string;
  os: string;
}

const GUESTS: Record<string, Guest> = {
  "100": {
    cores: 1,
    disk: "labthin:vm-100-disk-0,size=8G",
    ip: "192.168.1.100/24",
    mac: "BC:24:11:3A:7C:01",
    memory: "512 MiB",
    os: "debian",
    swap: "512 MiB",
  },
  "101": {
    cores: 2,
    disk: "labthin:vm-101-disk-0,size=16G",
    ip: "192.168.1.101/24",
    mac: "BC:24:11:3A:7C:02",
    memory: "1.00 GiB",
    os: "debian",
    swap: "512 MiB",
  },
  "102": {
    cores: 1,
    disk: "labthin:vm-102-disk-0,size=8G",
    ip: "dhcp",
    mac: "BC:24:11:3A:7C:03",
    memory: "512 MiB",
    os: "alpine",
    swap: "0 B",
  },
  "200": {
    cores: 2,
    disk: "tank:vm-200-disk-0,iothread=1,size=32G",
    ip: "192.168.1.200/24",
    mac: "BC:24:11:5E:21:9F",
    memory: "2.00 GiB",
    os: "l26",
    swap: "",
  },
};

const BACKUPS = (vmid: number, kind: string): Page => ({
  columns: ["Name", "Notes", "Date", "Format", "Size"],
  kind: "table",
  rows: [
    [
      `vzdump-${kind}-${vmid}-2026_12_19-02_00_04`,
      "nightly",
      "2026-12-19 02:00:04",
      kind === "qemu" ? "vma.zst" : "tar.zst",
      kind === "qemu" ? "3.41 GB" : "412.80 MB",
    ],
    [
      `vzdump-${kind}-${vmid}-2026_12_18-02_00_03`,
      "nightly",
      "2026-12-18 02:00:03",
      kind === "qemu" ? "vma.zst" : "tar.zst",
      kind === "qemu" ? "3.39 GB" : "409.12 MB",
    ],
  ],
});

const SNAPSHOTS: Page = {
  columns: ["Name", "RAM", "Date/Status", "Description"],
  kind: "table",
  rows: [
    ["before-upgrade", "No", "2026-12-12 18:04:51", "Before apt full-upgrade"],
    ["current", "", "NOW", "You are here!"],
  ],
};

const optionRows = (item: Resource, guest: Guest): [string, string][] =>
  item.kind === "lxc"
    ? [
        ["Start at boot", item.running ? "Yes" : "No"],
        ["Start/Shutdown order", "order=any"],
        ["OS Type", guest.os],
        ["Architecture", "amd64"],
        ["Console mode", "Default (tty)"],
        ["TTY count", "2"],
        ["Protection", "No"],
        ["Unprivileged container", "Yes"],
        ["Features", "nesting=1"],
      ]
    : [
        ["Name", item.name],
        ["Start at boot", "Yes"],
        ["Start/Shutdown order", "order=any"],
        ["OS Type", "Linux 6.x - 2.6 Kernel"],
        ["Boot Order", "scsi0, ide2, net0"],
        ["Use tablet for pointer", "Yes"],
        ["QEMU Guest Agent", "Enabled"],
        ["Protection", "No"],
      ];

/** A guest's pages besides its summary, filled from its sample settings. */
export function guestPage(item: Resource, page: string): Page | undefined {
  const guest = GUESTS[item.id];
  const vmid = item.vmid ?? 0;
  if (!guest) {
    return;
  }
  const ct = item.kind === "lxc";
  const pages: Record<string, Page> = {
    Backup: BACKUPS(vmid, ct ? "lxc" : "qemu"),
    "Cloud-Init": {
      kind: "list",
      rows: [
        ["User", "builder"],
        ["Password", "••••••••"],
        ["DNS domain", "use host settings"],
        ["DNS servers", "use host settings"],
        ["SSH public key", "ssh-ed25519 AAAAC3Nz…q8 builder@laptop"],
        ["Upgrade packages", "Yes"],
        ["IP Config (net0)", `ip=${guest.ip},gw=192.168.1.1`],
      ],
    },
    Console: { kind: "shell" },
    DNS: {
      kind: "list",
      rows: [
        ["Hostname", item.name],
        ["DNS domain", "use host settings"],
        ["DNS servers", "use host settings"],
      ],
    },
    Hardware: {
      columns: ["Device", "Value"],
      kind: "table",
      rows: [
        ["Memory", guest.memory],
        [
          "Processors",
          `${guest.cores} (1 sockets, ${guest.cores} cores) [host]`,
        ],
        ["BIOS", "Default (SeaBIOS)"],
        ["Display", "Default"],
        ["Machine", "Default (i440fx)"],
        ["SCSI Controller", "VirtIO SCSI single"],
        ["CD/DVD Drive (ide2)", "none,media=cdrom"],
        ["Hard Disk (scsi0)", guest.disk],
        [
          "Network Device (net0)",
          `virtio=${guest.mac},bridge=vmbr0,firewall=1`,
        ],
        ["Cloud-Init Drive (ide0)", "tank:vm-200-cloudinit,media=cdrom"],
      ],
    },
    Network: {
      columns: [
        "ID",
        "Name",
        "Bridge",
        "Firewall",
        "IP address",
        "Gateway",
        "MAC address",
      ],
      kind: "table",
      rows: [
        [
          "net0",
          "eth0",
          "vmbr0",
          "Yes",
          guest.ip,
          guest.ip === "dhcp" ? "" : "192.168.1.1",
          guest.mac,
        ],
      ],
    },
    Options: { kind: "list", rows: optionRows(item, guest) },
    Resources: {
      columns: ["Resource", "Value"],
      kind: "table",
      rows: [
        ["Memory", guest.memory],
        ["Swap", guest.swap],
        ["Cores", String(guest.cores)],
        ["Root Disk", guest.disk],
      ],
    },
    Snapshots: SNAPSHOTS,
  };
  return pages[page];
}
