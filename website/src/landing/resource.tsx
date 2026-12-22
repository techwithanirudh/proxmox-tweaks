"use client";
import { PageBar } from "./blocks";
import type { Resource } from "./data";
import { GuestSummary } from "./guest";
import { useDemo } from "./state";
import { NodeSummary, StatCard, Tile } from "./summary";
import { Table } from "./table";
import { Usage } from "./usage";
import type { Plot } from "./usage";

interface Storage {
  type: string;
  content: string;
  used: number;
  detail: string;
  plot: Pick<Plot, "step" | "steps" | "unit"> & { base: number };
}

const STORAGES: Record<string, Storage> = {
  labthin: {
    content: "Disk image, Container",
    detail: "0 B of 0 B",
    plot: { base: 0, step: 0.2, steps: 5, unit: " GiB" },
    type: "LVM-Thin",
    used: 0,
  },
  local: {
    content:
      "Backup, Disk image, Import, ISO image, Container, Snippets, Container template",
    detail: "4.73 of 9.64 GiB",
    plot: { base: 4.7, step: 1, steps: 5, unit: " GiB" },
    type: "Directory",
    used: 49.03,
  },
  tank: {
    content: "Disk image, Container",
    detail: "142.50 KiB of 448.00 MiB",
    plot: { base: 143, step: 30, steps: 5, unit: " KiB" },
    type: "ZFS",
    used: 0.03,
  },
};

function StorageSummary({ id }: { id: string }) {
  const storage = STORAGES[id];
  if (!storage) {
    return null;
  }
  const { base, ...axis } = storage.plot;
  return (
    <div className="lp-summary">
      <div className="grid gap-5 sm:grid-cols-3">
        <StatCard label="Usage" value={storage.used} detail={storage.detail} />
        <Tile label="Type" value={storage.type} detail="not shared" />
        <Tile
          label="Content"
          value={`${storage.content.split(", ").length} types`}
          detail={storage.content}
        />
      </div>
      <Usage
        height={198}
        plots={[
          {
            ...axis,
            title: "Usage",
            waves: [{ base, name: "Used", spread: base * 0.01 }],
          },
        ]}
      />
    </div>
  );
}

function RootSummary() {
  const { resources } = useDemo();
  const count = (kind: string) => {
    const all = resources.filter((item) => item.kind === kind);
    const on = all.filter((item) => item.running).length;
    return { detail: `${all.length - on} stopped`, value: `${on} running` };
  };
  return (
    <div className="lp-summary">
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="Health" value="Healthy" detail="standalone node" />
        <Tile label="Nodes" value="1 online" detail="0 offline" />
        <Tile label="Virtual machines" {...count("qemu")} />
        <Tile label="Containers" {...count("lxc")} />
      </div>
      <h2 className="-mb-1 flex min-h-8 items-center text-base leading-6 font-semibold">
        Resources
      </h2>
      <div className="grid gap-5 sm:grid-cols-3">
        <Tile label="CPU" value="14%" detail="of 2 CPUs" share={14} />
        <Tile label="Memory" value="83%" detail="1.59 of 1.92 GiB" share={83} />
        <Tile
          label="Storage"
          value="47%"
          detail="4.73 of 10.08 GiB"
          share={47}
        />
      </div>
      <Table
        chosen={null}
        onChoose={() => {}}
        part={{
          bold: 1,
          cols: [
            { f: 1.5, t: "Name", w: 120 },
            { f: 0.9, t: "ID" },
            { f: 1.5, t: "Support", w: 150 },
            { f: 1.9, t: "Server address", w: 140 },
            { f: 1.7, t: "CPU usage", w: 150 },
            { f: 1.7, t: "Memory usage", w: 150 },
            { f: 1.1, t: "Uptime" },
          ],
          title: "Nodes",
        }}
        rows={[
          { group: "Nodes" },
          [
            { dot: "on", t: "pt-test" },
            { sub: 1, t: "–" },
            { badge: 1, t: "No subscription" },
            { num: 1, t: "192.168.1.119" },
            { meter: 13.5, num: 1, t: "13.5%" },
            { meter: 82.9, num: 1, t: "82.9%" },
            { num: 1, t: "18:56:04" },
          ],
        ]}
      />
    </div>
  );
}

function PoolSummary() {
  return (
    <div className="lp-page">
      <div className="lp-part">
        <PageBar title="Summary" />
        <Table
          chosen={null}
          onChoose={() => {}}
          part={{
            bold: 1,
            cols: [
              { t: "Name", w: 256 },
              { f: 1, t: "Value" },
            ],
            plain: 1,
            title: "Summary",
          }}
          rows={[["Comment", { sub: 1, t: "Production guests" }]]}
        />
      </div>
    </div>
  );
}

/** The Summary tab of whatever is chosen in the tree. */
export function Summary({ item }: { item: Resource }) {
  switch (item.kind) {
    case "node": {
      return <NodeSummary />;
    }
    case "root": {
      return <RootSummary />;
    }
    case "storage": {
      return <StorageSummary id={item.id} />;
    }
    case "pool": {
      return <PoolSummary />;
    }
    default: {
      return <GuestSummary key={item.id} item={item} />;
    }
  }
}
