"use client";
import { TYPE_NAMES } from "./data";
import type { Resource, Stat } from "./data";
import { Details, StatCard } from "./summary";

interface View {
  stats: Stat[];
  details: [string, string][];
}

const GUESTS: Record<string, Stat[]> = {
  "100": [
    { detail: "of 1 CPU", label: "CPU", value: 0.84 },
    { detail: "92.41 MiB of 512 MiB", label: "Memory", value: 18.05 },
    { detail: "1.21 of 8 GiB", label: "Bootdisk", value: 15.13 },
  ],
  "101": [
    { detail: "of 2 CPUs", label: "CPU", value: 2.31 },
    { detail: "301.5 MiB of 1 GiB", label: "Memory", value: 29.44 },
    { detail: "2.87 of 16 GiB", label: "Bootdisk", value: 17.94 },
  ],
  "102": [
    { detail: "of 1 CPU", label: "CPU", value: 0 },
    { detail: "0 of 512 MiB", label: "Memory", value: 0 },
    { detail: "0.74 of 8 GiB", label: "Bootdisk", value: 9.25 },
  ],
  "200": [
    { detail: "of 2 CPUs", label: "CPU", value: 11.62 },
    { detail: "1.12 of 2 GiB", label: "Memory", value: 56 },
    { detail: "of 32 GiB", label: "Bootdisk", value: 0 },
  ],
};

const STORAGES: Record<string, [type: string, content: string, stat: Stat]> = {
  labthin: [
    "LVM-Thin",
    "Disk image, Container",
    { detail: "0 of 120 GiB", label: "Usage", value: 0 },
  ],
  local: [
    "Directory",
    "ISO image, Container template, Backup",
    { detail: "4.65 of 9.64 GiB", label: "Usage", value: 48.2 },
  ],
  tank: [
    "ZFS",
    "Disk image, Container",
    { detail: "1.02 MiB of 1.76 TiB", label: "Usage", value: 0 },
  ],
};

function guestView(item: Resource): View {
  return {
    details: [
      ["Status", item.running ? "running" : "stopped"],
      ["HA state", "none"],
      ["Node", "pt-test"],
      ["Uptime", item.running ? "05:07:41" : ""],
      ["Tags", item.tags?.join(", ") ?? ""],
    ],
    stats: GUESTS[item.id] ?? [],
  };
}

function viewOf(item: Resource): View {
  if (item.kind === "lxc" || item.kind === "qemu") {
    return guestView(item);
  }
  if (item.kind === "storage") {
    const [type, content, stat] = STORAGES[item.id] ?? [
      "",
      "",
      { detail: "", label: "Usage", value: 0 },
    ];
    return {
      details: [
        ["Type", type],
        ["Content", content],
        ["Enabled", "Yes"],
        ["Shared", "No"],
      ],
      stats: [stat],
    };
  }
  if (item.kind === "sdn") {
    return {
      details: [
        ["Type", "Zone"],
        ["Status", "available"],
        ["Node", "pt-test"],
      ],
      stats: [],
    };
  }
  if (item.kind === "pool") {
    return {
      details: [
        ["Members", "web (100), db (101)"],
        ["Comment", ""],
      ],
      stats: [],
    };
  }
  return {
    details: [
      ["Nodes", "1 online"],
      ["Guests", "3 running, 1 stopped"],
      ["Storages", "3"],
    ],
    stats: [],
  };
}

/** The summary of anything in the tree but the node: its meters, if it has any, and its details. */
export function ResourceSummary({ item }: { item: Resource }) {
  const { stats, details } = viewOf(item);
  return (
    <div className="flex flex-col gap-5 p-4 text-sm sm:p-6">
      {stats.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-3">
          {stats.map((stat) => (
            <StatCard key={stat.label} {...stat} />
          ))}
        </div>
      )}
      <section className="lp-card">
        <header>
          <h3>{TYPE_NAMES[item.kind]} details</h3>
        </header>
        <div className="lp-inner px-5 py-4">
          <Details
            rows={details.map(([key, value]) => [key, value || "None"])}
          />
        </div>
      </section>
    </div>
  );
}
