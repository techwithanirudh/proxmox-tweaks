/** The node's other pages in the demo, as plain tables and lists. */

export type Page =
  | {
      kind: "table";
      columns: string[];
      rows: string[][];
      empty?: string;
      warning?: string;
    }
  | { kind: "list"; rows: [string, string][] }
  | { kind: "text"; file: string; text: string }
  | { kind: "log" }
  | { kind: "shell" };

export const PAGES: Record<string, Page> = {
  "Disks/Directory": {
    columns: ["Path", "Device", "Type", "Options", "Unit file"],
    kind: "table",
    rows: [
      [
        "/mnt/pve/backups",
        "/dev/sdb1",
        "ext4",
        "defaults",
        "mnt-pve-backups.mount",
      ],
    ],
  },
  "Disks/LVM": {
    columns: ["Name", "Number of LVs", "Assigned to LVs", "Size", "Free"],
    kind: "table",
    rows: [["pve", "3", "93.41%", "511.48 GB", "33.70 GB"]],
  },
  "Disks/LVM-Thin": {
    columns: [
      "Name",
      "Volume group",
      "Usage",
      "Size",
      "Used",
      "Metadata usage",
    ],
    kind: "table",
    rows: [["data", "pve", "6.12%", "348.82 GB", "21.35 GB", "1.08%"]],
  },
  "Firewall/Log": {
    columns: ["Time", "Chain", "Action", "Source", "Destination", "Port"],
    kind: "table",
    rows: [
      [
        "02:51:44",
        "PVEFW-HOST-IN",
        "DROP",
        "192.168.1.57",
        "192.168.1.20",
        "23",
      ],
      [
        "02:49:12",
        "PVEFW-HOST-IN",
        "DROP",
        "192.168.1.57",
        "192.168.1.20",
        "445",
      ],
      [
        "02:41:03",
        "veth101i0-IN",
        "DROP",
        "192.168.1.88",
        "192.168.1.101",
        "5432",
      ],
    ],
  },
  "More/Notes": {
    file: "Notes",
    kind: "text",
    text: "Test node for Proxmox Tweaks.\n\n- web (100) serves the docs preview\n- db (101) is Postgres 17\n- builder (200) runs CI jobs at night",
  },
  "More/Replication": {
    columns: ["Guest", "Job", "Target", "Schedule", "Last sync", "Status"],
    kind: "table",
    empty: "No replication jobs. Replication needs a second node.",
    rows: [],
  },
  "More/Search": {
    columns: [
      "Type",
      "Description",
      "Disk usage",
      "Memory usage",
      "CPU usage",
      "Uptime",
    ],
    kind: "table",
    rows: [
      ["lxc", "100 (web)", "15.1%", "18.1%", "0.8% of 1 CPU", "05:07:41"],
      ["lxc", "101 (db)", "17.9%", "29.4%", "2.3% of 2 CPUs", "05:07:39"],
      ["lxc", "102 (made-here)", "9.3%", "", "", ""],
      ["qemu", "200 (builder)", "", "56.0%", "11.6% of 2 CPUs", "05:06:58"],
      ["node", "pt-test", "48.2%", "87.9%", "40.6% of 16 CPUs", "05:09:29"],
      ["storage", "local (pt-test)", "48.2%", "", "", ""],
    ],
  },
  "More/Subscription": {
    kind: "list",
    rows: [
      ["Status", "No valid subscription"],
      ["Server ID", "4F2C8A91D7E3B05A6C1F9E28D4B7A3C0"],
      ["Sockets", "1"],
      ["Last checked", "2026-12-19 02:00:12"],
    ],
  },
  "More/Task history": {
    columns: ["Start time", "End time", "User name", "Description", "Status"],
    kind: "table",
    rows: [
      ["Dec 19 02:00:04", "Dec 19 02:03:41", "root@pam", "Backup Job", "OK"],
      ["Dec 18 23:57:00", "Dec 18 23:57:01", "root@pam", "Shell", "OK"],
      [
        "Dec 18 23:50:41",
        "Dec 18 23:50:42",
        "root@pam",
        "CT 101 - Start",
        "OK",
      ],
      [
        "Dec 18 23:43:44",
        "Dec 18 23:43:45",
        "root@pam",
        "VM/CT 100 - Backup",
        "OK",
      ],
      [
        "Dec 18 21:12:09",
        "Dec 18 21:14:30",
        "root@pam",
        "Update package database",
        "OK",
      ],
    ],
  },
  "Disks/Overview": {
    columns: ["Device", "Type", "Usage", "Size", "Model"],
    kind: "table",
    rows: [
      ["/dev/nvme0n1", "nvme", "partitions", "512.11 GB", "Samsung SSD 980"],
      ["/dev/sda", "hdd", "ZFS", "2.00 TB", "ST2000DM008"],
    ],
  },
  "Disks/ZFS": {
    columns: ["Name", "Size", "Free", "Allocated", "Health"],
    kind: "table",
    rows: [["tank", "1.81 TB", "1.81 TB", "1.02 MB", "ONLINE"]],
  },
  "Firewall/Options": {
    kind: "list",
    rows: [
      ["Firewall", "Yes"],
      ["SMURFS filter", "Yes"],
      ["TCP flags filter", "No"],
      ["NDP", "Yes"],
      ["Log level in", "nolog"],
      ["Log level out", "nolog"],
    ],
  },
  "Firewall/Rules": {
    columns: ["On", "Type", "Action", "Macro", "Interface", "Source", "Dest."],
    kind: "table",
    empty: "No rules yet.",
    rows: [],
  },
  Shell: { kind: "shell" },
  "System/Certificates": {
    columns: ["File", "Issuer", "Expires"],
    kind: "table",
    rows: [
      ["pve-root-ca.pem", "Proxmox Virtual Environment", "2036-12-12"],
      ["pve-ssl.pem", "Proxmox Virtual Environment", "2028-12-14"],
    ],
  },
  "System/DNS": {
    kind: "list",
    rows: [
      ["Search domain", "home.arpa"],
      ["DNS server 1", "192.168.1.1"],
      ["DNS server 2", ""],
      ["DNS server 3", ""],
    ],
  },
  "System/Hosts": {
    file: "/etc/hosts",
    kind: "text",
    text: "127.0.0.1 localhost.localdomain localhost\n192.168.1.20 pt-test.home.arpa pt-test\n\n::1     ip6-localhost ip6-loopback\nfe00::0 ip6-localnet\nff00::0 ip6-mcastprefix\nff02::1 ip6-allnodes\nff02::2 ip6-allrouters",
  },
  "System/Network": {
    columns: ["Name", "Type", "Active", "Autostart", "CIDR", "Gateway"],
    kind: "table",
    rows: [
      ["enp1s0", "Network device", "Yes", "No", "", ""],
      ["vmbr0", "Linux bridge", "Yes", "Yes", "192.168.1.20/24", "192.168.1.1"],
    ],
  },
  "System/Options": {
    kind: "list",
    rows: [
      ["Start on boot delay", "0"],
      ["Wake on LAN", "none"],
      ["Ballooning target", "80%"],
    ],
  },
  "System/Services": {
    columns: ["Name", "Status", "Description"],
    kind: "table",
    rows: [
      ["chrony", "running", "chrony, an NTP client/server"],
      ["corosync", "dead", "Corosync Cluster Engine"],
      ["cron", "running", "Regular background program processing daemon"],
      ["postfix", "running", "Postfix Mail Transport Agent (instance -)"],
      ["pve-cluster", "running", "The Proxmox VE cluster filesystem"],
      ["pvedaemon", "running", "PVE API Daemon"],
      ["pveproxy", "running", "PVE API Proxy Server"],
      ["pvestatd", "running", "PVE Status Daemon"],
      ["sshd", "running", "OpenBSD Secure Shell server"],
    ],
  },
  "System/System log": { kind: "log" },
  "System/Time": {
    kind: "list",
    rows: [
      ["Time zone", "UTC"],
      ["Server time", "2026-12-19 02:56:12"],
      ["Local time", "2026-12-19 02:56:12"],
    ],
  },
  "Updates/Available updates": {
    columns: ["Package", "Version", "Description"],
    kind: "table",
    rows: [
      [
        "pve-manager",
        "9.3.1 → 9.3.2",
        "Proxmox Virtual Environment management tools",
      ],
      [
        "proxmox-kernel-7.0",
        "7.0.14-35 → 7.0.15-1",
        "Latest Proxmox kernel image",
      ],
      [
        "libpve-storage-perl",
        "9.1.4 → 9.1.5",
        "Proxmox VE storage management library",
      ],
      ["openssl", "3.5.4-1 → 3.5.4-1+deb13u1", "Secure Sockets Layer toolkit"],
    ],
  },
  "Updates/Repositories": {
    columns: ["On", "Types", "URIs", "Suites", "Components"],
    kind: "table",
    warning:
      "The no-subscription repository is not recommended for production use.",
    rows: [
      [
        "Yes",
        "deb",
        "http://deb.debian.org/debian",
        "trixie trixie-updates",
        "main contrib",
      ],
      [
        "Yes",
        "deb",
        "http://security.debian.org/debian-security",
        "trixie-security",
        "main contrib",
      ],
      [
        "Yes",
        "deb",
        "http://download.proxmox.com/debian/pve",
        "trixie",
        "pve-no-subscription",
      ],
    ],
  },
};
