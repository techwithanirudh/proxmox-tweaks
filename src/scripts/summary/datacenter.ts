import {
  heading,
  long,
  share,
  table,
  tiles,
  waitTable,
  waitTiles,
} from "../lib/blocks.ts";
import { badge, num, usage } from "../lib/cells.ts";
import { dot, esc, q } from "../lib/dom.ts";
import type { Resource } from "../lib/resources.ts";
import { count, percent } from "./page.ts";
import type { SummaryPage } from "./page.ts";

const COLUMNS: [title: string, width?: number][] = [
  ["Name"],
  ["ID", 90],
  ["Support", 150],
  ["Server address", 190],
  ["CPU usage", 170],
  ["Memory usage", 170],
  ["Uptime", 170],
];
const SUPPORT: Record<string, string> = {
  b: "Basic",
  c: "Community",
  p: "Premium",
  s: "Standard",
};

const resources = (type: string): Resource[] =>
  PVE.data.ResourceStore.getRange()
    .map(({ data }) => data)
    .filter((d: Resource) => d.type === type);

const sum = (list: Resource[], of: (d: Resource) => number) =>
  list.reduce((total, d) => total + (of(d) || 0), 0);

function guestTile(label: string, type: string) {
  const guests = resources(type).filter((d) => !d.template);
  const running = guests.filter((d) => d.status === "running").length;
  const unknown = guests.filter(
    (d) => !/running|stopped/.test(d.status)
  ).length;
  const stopped = guests.length - running - unknown;
  return {
    label,
    note: `${stopped} stopped${unknown ? `, ${unknown} unknown` : ""}`,
    value: `${running} running`,
  };
}

function countedStorages() {
  const picked = (Ext.state.Manager.get("dash-storages") || "")
    .split(",")
    .filter(Boolean);
  const counted = new Map<string | undefined, Resource>();
  for (const d of resources("storage")) {
    const shared = d.shared && d.storage !== "local";
    const key = picked.length || !shared ? d.id : d.storage;
    if (picked.length ? picked.includes(d.id) : !counted.has(key)) {
      counted.set(key, d);
    }
  }
  return [...counted.values()].filter((d) => d.status !== "unknown");
}

function usageTiles() {
  const nodes = resources("node");
  const storages = countedStorages();
  const cpus = sum(nodes, (d) => d.maxcpu);
  return tiles([
    {
      label: "CPU",
      note: `of ${cpus} CPUs`,
      ...percent(sum(nodes, (d) => d.cpu * d.maxcpu) / cpus, 0),
    },
    {
      label: "Memory",
      ...share(
        sum(nodes, (d) => d.mem),
        sum(nodes, (d) => d.maxmem),
        0
      ),
    },
    {
      label: "Storage",
      ...share(
        sum(storages, (d) => d.disk),
        sum(storages, (d) => d.maxdisk),
        0
      ),
    },
  ]);
}

export function datacenterPage(page: Ext.panel.Panel): SummaryPage {
  const cluster: Ext.data.Store = page.down("#nodeview").getStore().rstore;
  const members = () => cluster.getRange().map(({ data }) => data);

  const health = () => {
    const all = members();
    const head = all.find((d) => d.type === "cluster");
    const nodes = all.filter((d) => d.type === "node");
    const online = nodes.filter(
      (d) => d.online || d.status === "online"
    ).length;
    const failed = PVE.data.ResourceStore.getRange().filter(
      ({ data }) => data.hastate === "error"
    ).length;
    let state = online < nodes.length ? "Degraded" : "Healthy";
    let note = head ? `cluster ${head.name}` : "standalone node";
    if (failed) {
      state = "HA errors";
      note = count(failed, "guest", "guests");
    }
    if (head && !head.quorate) {
      state = "No quorum";
    }
    return tiles([
      { label: "Health", note, value: state },
      {
        label: "Nodes",
        note: `${nodes.length - online} offline`,
        value: `${online} online`,
      },
      guestTile("Virtual machines", "qemu"),
      guestTile("Containers", "lxc"),
    ]);
  };

  const nodeTable = () => {
    const known = new Map(
      members()
        .filter((d) => d.type === "node")
        .map((d) => [d.name, d])
    );
    return table(
      "Nodes",
      COLUMNS,
      resources("node").map((d) => {
        const member = known.get(d.node) ?? {};
        const online = member.online ?? d.status === "online";
        return {
          attrs: ` data-act="open" data-id="${esc(d.id)}"`,
          cells: [
            `<span class="pt-state">${dot(online ? "on" : "error")}<span class="pt-strong">${esc(d.node)}</span></span>`,
            num(member.nodeid || ""),
            badge("secondary", SUPPORT[member.level] ?? "No subscription"),
            num(member.ip),
            usage(d.cpu),
            usage(d.maxmem ? d.mem / d.maxmem : Number.NaN),
            num(long(d.uptime)),
          ],
        };
      })
    );
  };

  return {
    acts: {
      open: ({ dataset }) => q("pveStdWorkspace")[0].selectById(dataset.id),
    },
    charts: [],
    parts: [health, () => heading("Resources"), usageTiles, nodeTable],
    ready: () => resources("node").length && cluster.getCount(),
    stores: [PVE.data.ResourceStore, cluster],
    wait: [
      () =>
        waitTiles(["Health", "Nodes", "Virtual machines", "Containers"], []),
      () => heading("Resources"),
      () => waitTiles(["CPU", "Memory", "Storage"]),
      () => waitTable("Nodes", COLUMNS),
    ],
  };
}
