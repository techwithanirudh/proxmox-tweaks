import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

import { pool, runInBrowser } from "../browser/run.ts";

interface Line {
  done: number;
  failed: string[];
  errors: string[];
  probe?: unknown;
}

const SHOTS = [
  ["login"],
  ["dc-summary", "dc-storage", "dc-options", "node-summary"],
  ["ct-summary", "vm-hardware", "node-services", "node-disks"],
  ["ct-tags", "ct-tags-edit"],
  ["vm-summary"],
  [
    "create-vm",
    "create-vm-disks",
    "create-vm-cpu-end",
    "confirm",
    "edit-dialog",
  ],
  ["create-vm-steps", "create-ct"],
  [
    "tree-menu",
    "shell-menu",
    "tab-menu",
    "dc-tab-menu",
    "dc-cluster-menu",
    "dc-cluster",
    "tree-view",
    "more-menu",
    "more-click",
    "more-pick",
    "more-ct",
    "more-dc",
    "more-folded",
    "ct-console",
    "ct-ipset",
    "ct-fwlog",
    "ct-fwlog-span",
    "pool-summary",
    "pool-members",
    "dc-search",
    "dc-sg",
    "tasks-filter",
    "add-menu",
    "tooltip",
    "task-log",
    "task-output",
    "node-syslog",
    "node-syslog-span",
  ],
  [
    "vm-snapshots",
    "vm-take-snapshot",
    "vm-add-disk",
    "vm-backup",
    "ct-resources",
  ],
  ["dc-backup", "dc-backup-add", "dc-users", "dc-user-add", "dc-permissions"],
  ["dc-user-realm", "dc-user-add-pve", "required-tip", "date-menu"],
  ["status-log", "tasks-open"],
  [
    "dc-ha",
    "dc-firewall",
    "firewall-rule-add",
    "storage-add",
    "storage-add-dir",
  ],
  [
    "node-network",
    "network-create",
    "node-updates",
    "node-tasks",
    "storage-summary",
  ],
  [
    "dc-notes",
    "dc-replication",
    "dc-tokens",
    "pool-create",
    "storage-edit",
    "realm-ldap",
    "realm-openid",
    "san-iscsi",
    "san-fc",
    "ha-add",
    "dc-nextid",
    "user-edit",
    "bulk-start",
    "dots-dc",
    "dots-ct",
    "sdn-vxlan",
    "ct-clone",
    "pool-remove",
    "ct-destroy",
    "ct-stop-ask",
    "dc-ha-rules",
    "ha-rule-menu",
    "ha-rule-node",
    "ha-rule-resource",
    "dc-san",
    "dc-sdn",
    "dc-sdnzone",
    "dc-sdnvnet",
    "dc-sdnoptions",
    "dc-sdnfabrics",
    "dc-sdnfirewall",
    "dc-sdnmappings",
    "dc-sdnprefixlists",
    "dc-sdnroutemaps",
    "dc-ha-fencing",
    "dc-cputypes",
    "dc-directories",
    "sdnfw-picked",
    "sdnfw-options",
    "vm-fwoptions",
    "apt-picked",
    "apt-changelogs",
    "apt-termlog",
    "accesslog-span",
    "zone-content",
    "zone-perm",
    "zone-bridges",
    "ct-stopped",
    "ct-charts",
    "repo-picked",
    "node-accesslog",
    "node-apthistory",
    "node-ceph",
    "node-fwlog",
    "node-fwoptions",
    "node-notes",
    "node-replication",
    "node-san",
    "node-iscsi",
    "node-nvmeof",
    "node-search",
    "vm-aliases",
    "vm-fwlog",
    "vm-ipset",
    "vm-monitor",
    "ct-firewall",
    "ct-aliases",
    "ct-fwoptions",
    "ct-backup",
    "dc-aliases",
    "dc-ipset",
    "dc-ceph",
    "storage-import",
    "storage-snippets",
    "dc-fwoptions",
    "notes-edit",
    "token-add",
    "token-edit",
    "dc-tfa",
    "dc-groups",
  ],
  ["dc-pools", "dc-roles", "dc-realms", "dc-acme", "dc-metrics"],
  ["dc-notify", "dc-mapping", "dc-support", "node-dns"],
  ["node-hosts", "node-time", "node-certs", "node-repos", "node-firewall"],
  ["node-zfs", "node-dirs", "node-thin", "node-subscription"],
  ["node-options", "vm-options", "vm-cloudinit", "vm-tasks", "vm-firewall"],
  [
    "vm-permissions",
    "vm-replication",
    "ct-network",
    "ct-net-edit",
    "ct-dns",
    "ct-options",
  ],
  [
    "ct-snapshots",
    "storage-content",
    "storage-backups",
    "storage-templates",
    "storage-perm",
  ],
  ["storage-disks", "storage-volumes"],
  ["create-hover"],
];
const BUILDS: Record<string, string> = {
  // LITE_BUILD names another build, to compare two.
  lite: process.env.LITE_BUILD ?? "dist/proxmox-tweaks-lite.user.css",
  script: "dist/proxmox-tweaks.user.js",
};

const { values } = parseArgs({
  options: {
    modes: { default: "light,dark", type: "string" },
    only: { default: "", type: "string" },
    probe: { default: "", type: "string" },
    variants: { default: "stock,lite,script", type: "string" },
    wide: { default: "1440", type: "string" },
    workers: { default: "3", type: "string" },
  },
});
const here = import.meta.dirname;
const out = resolve(process.env.LITE_OUT ?? join(here, "out"));
const only = new RegExp(values.only);
const root = join(here, "../..");

// A browser run ends after two minutes, room for about a dozen shots.
const batches = (shots: string[]) =>
  Array.from({ length: Math.ceil(shots.length / 12) }, (_, i) =>
    shots.slice(i * 12, i * 12 + 12)
  );

const jobs = values.variants.split(",").flatMap((variant) =>
  values.modes.split(",").flatMap((mode) =>
    SHOTS.map((shots) => shots.filter((shot) => only.test(shot)))
      .flatMap(batches)
      .map((shots) => ({ mode, shots, variant }))
  )
);

await pool(jobs, Number(values.workers), async ({ mode, shots, variant }) => {
  // Other window widths land in their own folders, such as "lite-light-1024".
  const size = values.wide === "1440" ? "" : `-${values.wide}`;
  const folder = join(out, `${variant}-${mode}${size}`);
  mkdirSync(folder, { recursive: true });
  const build = BUILDS[variant];
  const { output, said } = await runInBrowser<Line>({
    code: [join(here, "shots.js")],
    constants: {
      LIMIT: 110_000,
      MODE: mode,
      PROBE: values.probe,
      SHOTS: shots,
      VARIANT: variant,
      WIDE: Number(values.wide),
    },
    files: build ? { build: resolve(root, build) } : {},
    save: (name, body) => Bun.write(join(folder, name), body),
    title: "Proxmox Tweaks lite screenshots",
  });
  const [result] = said;
  if (result?.probe !== undefined) {
    await Bun.write(
      join(folder, `probe-${shots[0]}.json`),
      JSON.stringify(result.probe, null, 1)
    );
    delete result.probe;
  }
  console.log(
    `${variant}-${mode} ${shots.join(" ")}:`,
    result ? JSON.stringify(result) : output.slice(-600)
  );
});
