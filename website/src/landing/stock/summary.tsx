"use client";
import { NODE_DETAILS, NODE_STATS, TREE_ORDER } from "../data";
import type { Resource } from "../data";
import { useDemo } from "../state";
import { Uptime } from "../summary";
import { useToast } from "../toast";
import { BoxPanel, Charted, Info } from "./box";
import { Btn } from "./controls";
import { GuestStatus } from "./guest";
import { Fa } from "./icon";
import { guestCharts, nodeCharts } from "./plots";
import { StorageSummary } from "./storage";

const STOCK_LABELS: Record<string, string> = {
  "Boot mode": "Boot Mode",
  "Kernel version": "Kernel Version",
  "Manager version": "Manager Version",
};
const FACTS = ["CPU(s)", "Kernel version", "Boot mode", "Manager version"];

function NodeStatus() {
  const { open } = useDemo();
  const [cpu, memory, disk] = NODE_STATS.map((stat) => stat.value);
  return (
    <BoxPanel
      title={
        <>
          pt-test (Uptime: <Uptime />)
        </>
      }
      height={314}
    >
      <div className="st-node-status">
        <div>
          <Info label="CPU usage" icon="cpu" part={cpu}>
            {`${cpu}% of 2 CPUs`}
          </Info>
          <Info label="Load average" icon="server">
            0.70,0.49,0.41
          </Info>
        </div>
        <div className="pt-3">
          <Info label="IO delay" icon="clock-o" part={0.07}>
            0.07%
          </Info>
        </div>
        <div>
          <Info label="RAM usage" icon="ram" part={memory}>
            {`${memory}% (1.59 GiB of 1.92 GiB)`}
          </Info>
          <Info label="/ HD space" icon="hdd-o" part={disk}>
            {`${disk}% (4.73 GiB of 9.64 GiB)`}
          </Info>
        </div>
        <div>
          <Info label="KSM sharing">0 B</Info>
          <Info label="SWAP usage" icon="refresh" part={0}>
            N/A
          </Info>
        </div>
      </div>
      <div className="st-facts">
        {FACTS.map((name) => (
          <Info key={name} label={STOCK_LABELS[name] ?? name}>
            {NODE_DETAILS.find(([label]) => label === name)?.[1]}
          </Info>
        ))}
        <Info label="Repository Status">
          <button
            type="button"
            onClick={() => open("aptrepositories")}
            className="st-repos"
          >
            <Fa name="check-circle" className="good" />
            Proxmox VE updates
            <Fa name="exclamation-circle" className="warn ml-2" />
            Non production-ready repository enabled!
            <Fa name="chevron-right" className="ml-1" />
          </button>
        </Info>
      </div>
    </BoxPanel>
  );
}

function PoolSummary() {
  return (
    <div className="st-summary">
      <div className="scroll">
        <BoxPanel title="Status">
          <div className="st-row pool">
            <span>Comment</span>
            <span>Production guests</span>
          </div>
        </BoxPanel>
      </div>
    </div>
  );
}

export const guestCount = (resources: Resource[], kind: string) => {
  const all = resources.filter(
    (item) => item.kind === kind && TREE_ORDER.includes(item.id)
  );
  const on = all.filter((item) => item.running).length;
  return [on, all.length - on] as const;
};

/** The Summary page of a node, a guest, a storage or a pool. */
export function ItemSummary({ item }: { item: Resource }) {
  const toast = useToast();
  if (item.kind === "node") {
    return (
      <Charted
        charts={nodeCharts}
        tools={
          <Btn
            label="Package versions"
            onPress={() => toast("Package versions is off in the demo.")}
          />
        }
      >
        <NodeStatus />
      </Charted>
    );
  }
  if (item.kind === "storage") {
    return <StorageSummary id={item.id} />;
  }
  if (item.kind === "pool") {
    return <PoolSummary />;
  }
  return (
    <Charted
      charts={(view) => guestCharts(item.id, item.running === true, view)}
    >
      <GuestStatus item={item} />
    </Charted>
  );
}
