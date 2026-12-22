/** What the steps of the Create VM and Create CT windows ask for. */

/** A form's line: a field ("text", "password", "number"), a list, a checkbox, or "-" for a rule. */
export type FormLine =
  | "-"
  | {
      label: string;
      value?: string;
      hint?: string;
      type?: "password" | "number" | "area";
    }
  | { label: string; pick: string }
  | { label: string; on: boolean }
  | { button: string };

export interface Step {
  name: string;
  left: FormLine[];
  right?: FormLine[];
  below?: FormLine[];
  tags?: true;
}

const DNS: FormLine[] = [
  { hint: "use host settings", label: "DNS domain:" },
  { hint: "use host settings", label: "DNS servers:" },
];

export const VM: Step[] = [
  {
    below: [
      { label: "vCPU Architecture:", pick: "Default (Host Architecture)" },
    ],
    left: [
      { label: "Node:", pick: "pt-test" },
      { label: "VM ID:", type: "number", value: "103" },
      { label: "Name:" },
      { label: "Add to HA:", on: false },
      "-",
      { label: "Start at boot:", on: false },
    ],
    name: "General",
    right: [
      { label: "Resource Pool:", pick: "" },
      { hint: "any", label: "Start/Shutdown order:" },
      { hint: "default", label: "Startup delay:" },
      { hint: "default", label: "Shutdown timeout:" },
    ],
    tags: true,
  },
  {
    left: [
      { label: "Storage:", pick: "local" },
      { label: "ISO image:", pick: "debian-13-netinst.iso" },
    ],
    name: "OS",
    right: [
      { label: "Type:", pick: "Linux" },
      { label: "Version:", pick: "7.x - 2.6 Kernel" },
    ],
  },
  {
    left: [
      { label: "Graphic card:", pick: "Default" },
      { label: "Machine:", pick: "Default (i440fx)" },
      { label: "BIOS:", pick: "Default (SeaBIOS)" },
    ],
    name: "System",
    right: [
      { label: "SCSI Controller:", pick: "VirtIO SCSI single" },
      { label: "Qemu Agent:", on: false },
      { label: "Add TPM:", on: false },
    ],
  },
  {
    left: [
      { label: "Bus/Device:", pick: "SCSI" },
      { label: "Storage:", pick: "local" },
      { label: "Disk size (GiB):", type: "number", value: "32" },
      { label: "Format:", pick: "QEMU image format (qcow2)" },
    ],
    name: "Disks",
    right: [
      { label: "Cache:", pick: "Default (No cache)" },
      { label: "Discard:", on: false },
      { label: "IO thread:", on: true },
    ],
  },
  {
    left: [
      { label: "Sockets:", type: "number", value: "1" },
      { label: "Cores:", type: "number", value: "1" },
    ],
    name: "CPU",
    right: [
      { label: "Type:", pick: "x86-64-v2-AES" },
      { label: "Total cores:", value: "1" },
    ],
  },
  {
    left: [
      { label: "Memory (MiB):", type: "number", value: "2048" },
      { label: "Minimum memory (MiB):", type: "number", value: "2048" },
      { hint: "Default (1000)", label: "Shares:" },
      { label: "Ballooning Device:", on: true },
    ],
    name: "Memory",
  },
  {
    left: [
      { label: "Bridge:", pick: "vmbr0" },
      { hint: "no VLAN", label: "VLAN Tag:" },
      { label: "Firewall:", on: true },
    ],
    name: "Network",
    right: [
      { label: "Model:", pick: "VirtIO (paravirtualized)" },
      { hint: "auto", label: "MAC address:" },
    ],
  },
  { left: [], name: "Confirm" },
];

export const CT: Step[] = [
  {
    left: [
      { label: "Node:", pick: "pt-test" },
      { label: "CT ID:", type: "number", value: "103" },
      { label: "Hostname:" },
      { label: "Unprivileged container:", on: true },
      { label: "Nesting:", on: true },
      { label: "Add to HA:", on: false },
      "-",
    ],
    name: "General",
    right: [
      { label: "Resource Pool:", pick: "" },
      { label: "Password:", type: "password" },
      { label: "Confirm password:", type: "password" },
      { label: "SSH public key(s):", type: "area" },
      { button: "Load SSH Key File" },
    ],
    tags: true,
  },
  {
    left: [
      { label: "Storage:", pick: "local" },
      { label: "Template:", pick: "alpine-3.23-default_amd64.tar.xz" },
    ],
    name: "Template",
  },
  {
    left: [
      { label: "Storage:", pick: "local" },
      { label: "Disk size (GiB):", type: "number", value: "8" },
    ],
    name: "Disks",
    right: [
      { label: "ACLs:", pick: "Default" },
      { label: "Skip replication:", on: false },
    ],
  },
  { left: [{ label: "Cores:", type: "number", value: "1" }], name: "CPU" },
  {
    left: [
      { label: "Memory (MiB):", type: "number", value: "512" },
      { label: "Swap (MiB):", type: "number", value: "512" },
    ],
    name: "Memory",
  },
  {
    left: [
      { label: "Name:", value: "eth0" },
      { hint: "auto", label: "MAC address:" },
      { label: "Bridge:", pick: "vmbr0" },
      { hint: "no VLAN", label: "VLAN Tag:" },
      { label: "Firewall:", on: true },
    ],
    name: "Network",
    right: [
      { hint: "None", label: "IPv4/CIDR:" },
      { label: "Gateway (IPv4):" },
      { hint: "None", label: "IPv6/CIDR:" },
      { label: "Gateway (IPv6):" },
    ],
  },
  { left: DNS, name: "DNS" },
  { left: [], name: "Confirm" },
];
