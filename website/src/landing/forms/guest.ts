import type { Made, Resource } from "../data";
import type { Book } from "./book";
import { diskName, disksOf } from "./disks";
import { asGuest } from "./made";
import type { Edit, GuestKind, Value, Values } from "./types";
import { editOf, firstValues } from "./use";
import type { FormState } from "./use";

/** The fields of every step of a wizard, by the step's name. */
export type Steps = Record<string, FormState>;

const SCSI: Record<string, string> = {
  "Default (LSI 53C895A)": "",
  "LSI 53C810": "lsi53c810",
  "LSI 53C895A": "lsi",
  "MegaRAID SAS 8708EM2": "megasas",
  "VMware PVSCSI": "pvscsi",
  "VirtIO SCSI": "virtio-scsi-pci",
  "VirtIO SCSI single": "virtio-scsi-single",
};

const CARDS: Record<string, string> = {
  "Intel E1000": "e1000",
  "Intel E1000E": "e1000e",
  "Realtek RTL8139": "rtl8139",
  "VMware vmxnet3": "vmxnet3",
};

const SYSTEMS: Record<string, string> = {
  "10/2016/2019": "win10",
  "11/2022/2025": "win11",
  "2.4 Kernel": "l24",
  "7.x - 2.6 Kernel": "l26",
  "8.x/2012/2012r2": "win8",
  "Solaris Kernel": "solaris",
};

const readerOf = (steps: Steps) => (step: string, name: string) =>
  steps[step]?.get(name) ?? "";

type Read = ReturnType<typeof readerOf>;

/** Puts "name=value" pairs behind each other, without the empty ones. */
const joined = (head: string[], pairs: Record<string, Value>) =>
  [
    ...head,
    ...Object.entries(pairs)
      .filter(([, value]) => value)
      .map(([name, value]) => `${name}=${value === true ? 1 : value}`),
  ].join(",");

function network(read: Read, guest: GuestKind) {
  const of = (name: string) => read("Network", name);
  if (guest === "VM") {
    const card = CARDS[String(of("model"))] ?? "virtio";
    return joined([of("macaddr") ? `${card}=${of("macaddr")}` : card], {
      bridge: of("bridge"),
      firewall: of("firewall"),
      tag: of("tag"),
    });
  }
  const address = (mode: string, name: string) =>
    of(mode) === "static" ? of(name) : of(mode);
  return joined([], {
    name: of("name"),
    bridge: of("bridge"),
    firewall: of("firewall"),
    gw: of("gw"),
    gw6: of("gw6"),
    hwaddr: of("hwaddr"),
    ip: address("ipv4mode", "ip"),
    ip6:
      address("ipv6mode", "ip6") === "slaac"
        ? "auto"
        : address("ipv6mode", "ip6"),
    tag: of("tag"),
  });
}

function disks(steps: Steps, guest: GuestKind) {
  const state = steps.Disks;
  if (!state) {
    return {};
  }
  return Object.fromEntries(
    disksOf(state).map((disk) => {
      const of = (name: string) => state.valueOf(name, disk);
      const place = `${of("hdstorage")}:${of("disksize")}`;
      const [, format] = /\((\w+)\)/.exec(String(of("diskformat"))) ?? [];
      const text =
        guest === "VM"
          ? joined([place], {
              discard: of("discard") && "on",
              format: of("hdstorage") === "local" ? (format ?? "") : "",
              iothread: of("iothread") && "on",
            })
          : place;
      return [diskName(state, disk), text];
    })
  );
}

function machine(read: Read): Values {
  const iso = `${read("OS", "storage")}:iso/${read("OS", "iso image")},media=cdrom`;
  const media: Record<string, string> = {
    "do not use any media": "none,media=cdrom",
    "use cd/dvd disc image file (iso)": iso,
  };
  return {
    agent: read("System", "agent") && "1",
    cores: read("CPU", "cores"),
    cpu: read("CPU", "cputype") || "x86-64-v2-AES",
    ide2: media[String(read("OS", "mediaType"))] ?? "cdrom,media=cdrom",
    memory: read("Memory", "memory"),
    name: read("General", "name"),
    numa: read("CPU", "numa") ? "1" : "0",
    ostype: SYSTEMS[String(read("OS", "ostype"))] ?? "other",
    scsihw: SCSI[String(read("System", "scsihw"))] ?? "",
    sockets: read("CPU", "sockets"),
  };
}

function container(read: Read): Values {
  return {
    cores: read("CPU", "cores"),
    features: read("General", "features") && "nesting=1",
    hostname: read("General", "hostname"),
    memory: read("Memory", "memory"),
    nameserver: read("DNS", "nameserver"),
    ostemplate: `${read("Template", "tmplstorage")}:vztmpl/${read("Template", "ostemplate")}`,
    searchdomain: read("DNS", "searchdomain"),
    swap: read("Memory", "swap"),
    unprivileged: read("General", "unprivileged") ? "1" : "0",
  };
}

/** What the last step lists: every setting as Proxmox sends it. */
export function confirmRows(guest: GuestKind, steps: Steps, none: string) {
  const read = readerOf(steps);
  const values: Values = {
    ...(guest === "VM" ? machine(read) : container(read)),
    ...disks(steps, guest),
    net0: read("Network", "nonetwork") ? "" : network(read, guest),
    nodename: read("General", "nodename"),
    onboot: read("General", "onboot") && "1",
    pool: read("General", "pool"),
    tags: String(read("General", "tags")).replaceAll(",", ";"),
    vmid: read("General", "vmid"),
  };
  if (guest === "CT") {
    values["ssh-public-keys"] = read("General", "ssh-public-keys");
  }
  // a container's window sends these two even when they are empty
  const kept = guest === "CT" ? new Set(["pool", "ssh-public-keys"]) : null;
  return Object.entries(values)
    .filter(([name, value]) => value || kept?.has(name))
    .map(([name, value]) => [name, String(value || none)])
    .toSorted(([a = ""], [b = ""]) => a.localeCompare(b));
}

/** The windows of a new guest that open with what the wizard was given: which one, from which step, and its fields. */
const TAKEN: Record<
  GuestKind,
  [window: string, step: string, names: string[]][]
> = {
  CT: [
    ["resources#0#0", "Memory", ["memory", "swap"]],
    ["resources#0#2", "CPU", ["cores", "cpulimit", "cpuunits"]],
    [
      "network#0#0",
      "Network",
      "name bridge tag firewall ipv4mode ip gw ipv6mode ip6 gw6 rate mtu link_down".split(
        " "
      ),
    ],
    ["dns#0#1", "DNS", ["searchdomain", "nameserver"]],
  ],
  VM: [
    ["hardware#0#0", "Memory", ["memory", "balloon", "shares"]],
    ["hardware#0#1", "CPU", ["sockets", "cores", "cputype", "numa"]],
    ["hardware#0#2", "System", ["bios"]],
    ["hardware#0#4", "System", ["machine"]],
    ["hardware#0#5", "System", ["scsihw"]],
    [
      "hardware#0#7",
      "Network",
      ["bridge", "model", "tag", "firewall", "rate", "mtu", "queues"],
    ],
    ["options#0#1", "General", ["onboot"]],
    ["options#0#3", "OS", ["osbase", "ostype"]],
  ],
};

/** The settings of a new guest, kept as if they had been saved in its own windows. */
function editsOf(guest: GuestKind, steps: Steps, item: Resource, book: Book) {
  const read = readerOf(steps);
  const edits: Record<string, Edit> = {};
  for (const [window, step, names] of TAKEN[guest]) {
    const found = book.find(`${item.like}#${window}`);
    if (found) {
      const win = asGuest(found, item);
      const own = firstValues(win);
      const get = (name: string): Value =>
        names.includes(name) ? read(step, name) : (own[name] ?? "");
      edits[`${item.id}#${window}`] = editOf(win, get);
    }
  }
  return edits;
}

const outputOf = (rows: string[][], { id, kind, made }: Resource) => {
  const value = Object.fromEntries(rows);
  return kind === "qemu"
    ? `scsi0: successfully created disk '${String(value.scsi0).split(":")[0]}:${id}/vm-${id}-disk-0.qcow2,iothread=1,size=${made?.disk}G'\nTASK OK`
    : [
        `Formatting '/var/lib/vz/images/${id}/vm-${id}-disk-0.raw', fmt=raw size=${(made?.disk ?? 0) * 1024 ** 3} preallocation=off`,
        "Creating filesystem with 4k blocks",
        `extracting archive '/var/lib/vz/template/cache/${String(value.ostemplate).split("/")[1]}'`,
        "Detected container architecture: amd64",
        "Creating SSH host key 'ssh_host_ed25519_key' - this may take some time ...",
        "TASK OK",
      ].join("\n");
};

/** What the wizard makes: a guest for the tree, its settings, and the log of the task. */
export function guestFrom(guest: GuestKind, steps: Steps, book: Book) {
  const read = readerOf(steps);
  const text = (step: string, name: string) => String(read(step, name));
  const id = text("General", "vmid");
  const cores = Number(text("CPU", "cores")) || 1;
  const made: Made = {
    address: text("Network", "ip") || undefined,
    cores: cores * (Number(text("CPU", "sockets")) || 1),
    disk: Number(steps.Disks?.valueOf("disksize", "0")) || 1,
    memory: Number(text("Memory", "memory")) || 512,
    pool: text("General", "pool") || undefined,
  };
  const tags = text("General", "tags").split(",").filter(Boolean);
  const vm = guest === "VM";
  const item: Resource = {
    id,
    kind: vm ? "qemu" : "lxc",
    like: vm ? "200" : "102",
    made,
    name:
      text("General", vm ? "name" : "hostname") ||
      (vm ? `VM ${id}` : `CT${id}`),
    running: read("Confirm", "start") === true,
    vmid: Number(id),
    ...(tags.length > 0 && { tags }),
  };
  const rows = confirmRows(guest, steps, "");
  return {
    edits: editsOf(guest, steps, item, book),
    item,
    output: outputOf(rows, item),
  };
}
