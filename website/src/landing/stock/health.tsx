"use client";
import { useDemo } from "../state";
import { BoxPanel } from "./box";
import type { Column } from "./data";
import { Grid } from "./grid";
import { Fa } from "./icon";
import { guestCount } from "./summary";

const Count = ({
  icon,
  color,
  label,
  value,
}: {
  icon: string;
  color: string;
  label: string;
  value: number;
}) => (
  <p className="count">
    <span>
      <Fa name={icon} className={color} /> {label}
    </span>
    <span>{value}</span>
  </p>
);

/** A half ring that fills from the left, with its share under it. */
function Gauge({
  title,
  value,
  detail,
}: {
  title: string;
  value: number;
  detail: string;
}) {
  const length = Math.PI * 78;
  return (
    <div className="gauge">
      <h4>{title}</h4>
      <svg
        viewBox="0 0 200 110"
        width="200"
        height="110"
        role="img"
        aria-label={`${title}: ${value}%`}
      >
        <path d="M22 100a78 78 0 0 1 156 0" className="track" />
        <path
          d="M22 100a78 78 0 0 1 156 0"
          className="fill"
          strokeDasharray={`${(length * value) / 100} ${length}`}
        />
        <text x="100" y="98" textAnchor="middle">{`${value}%`}</text>
      </svg>
      <p>{detail}</p>
    </div>
  );
}

const NODE_COLUMNS: Column[] = [
  { f: 1, t: "Name", w: 132 },
  { f: 1, t: "ID", w: 44 },
  { f: 1, t: "Online", w: 44 },
  { f: 1, t: "Support", w: 88 },
  { f: 1, t: "Server Address", w: 132 },
  { f: 1, t: "CPU usage", w: 132 },
  { f: 1, t: "Memory usage", w: 132 },
  { f: 1, t: "Uptime", w: 132 },
];

/** The Datacenter's Summary page. */
export function Health() {
  const { resources } = useDemo();
  const [machinesOn, machinesOff] = guestCount(resources, "qemu");
  const [containersOn, containersOff] = guestCount(resources, "lxc");
  const guests = [
    ["Virtual Machines", machinesOn, machinesOff],
    ["LXC Container", containersOn, containersOff],
  ] as const;
  return (
    <div className="st-summary">
      <div className="scroll st-health">
        <BoxPanel title="Health" height={204}>
          <div className="half">
            <h4>Status</h4>
            <Fa name="check-circle" className="good huge" />
            <p>Standalone node - no cluster defined</p>
            <p className="mt-2">Cluster ID: k3m8vq2xtz7hw4nd9cbe</p>
          </div>
          <div className="half nodes">
            <h4>Nodes</h4>
            <Count icon="check" color="good" label="Online" value={1} />
            <Count icon="times" color="bad" label="Offline" value={0} />
          </div>
        </BoxPanel>
        <BoxPanel title="Guests" height={204}>
          {guests.map(([title, on, off]) => (
            <div key={title} className="half guests">
              <h4>{title}</h4>
              <Count
                icon="play-circle"
                color="good"
                label="Running"
                value={on}
              />
              <Count
                icon="stop-circle"
                color="dim"
                label="Stopped"
                value={off}
              />
            </div>
          ))}
        </BoxPanel>
        <BoxPanel title="Resources" height={204}>
          <Gauge title="CPU" value={14} detail="of 2 CPU(s)" />
          <Gauge title="Memory" value={83} detail="1.59 GiB of 1.92 GiB" />
          <Gauge title="Storage" value={47} detail="5.08 GB of 10.83 GB" />
        </BoxPanel>
        <BoxPanel title="Nodes" height={90}>
          <Grid
            label="Nodes"
            cols={NODE_COLUMNS}
            rows={[
              [
                "pt-test",
                "-",
                { c: "good", i: "check" },
                "-",
                "192.168.1.119",
                "14%",
                "83%",
                "18:56:04",
              ],
            ]}
            wide={940}
            chosen={null}
            onChoose={() => {}}
          />
        </BoxPanel>
      </div>
    </div>
  );
}
