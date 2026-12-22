"use client";
import { useState } from "react";
import type { ReactNode } from "react";

import { EmptyCard } from "./blocks";
import type { Resource, Stat } from "./data";
import { Icon } from "./icon";
import { useDemo } from "./state";
import { Card, Details, StatCard, Uptime } from "./summary";
import { useToast } from "./toast";
import { Usage } from "./usage";
import type { Plot } from "./usage";

export interface Guest {
  cpu: number;
  cores?: number;
  /** MiB in use, and what it may use. */
  memory: [used: number, of: number];
  disk?: [used: number, of: number];
  size: string;
  uptime: number;
  ha: string;
  os?: string;
  address?: string;
  notes?: ReactNode;
}

export const GUESTS: Record<string, Guest> = {
  "100": {
    address: "192.168.1.103",
    cpu: 0.84,
    disk: [10.75, 185.43],
    ha: "None",
    memory: [13.7, 64],
    os: "Alpine",
    size: "204.00 MiB",
    uptime: 68_160,
  },
  "101": {
    address: "192.168.1.104",
    cpu: 2.31,
    disk: [26.33, 185.43],
    ha: "None",
    memory: [37.7, 64],
    notes: (
      <>
        Runs <b className="font-semibold">Postgres</b>. See{" "}
        <a
          href="https://www.postgresql.org/docs/"
          target="_blank"
          rel="noreferrer"
          className="lp-link"
        >
          docs
        </a>
        .
      </>
    ),
    os: "Alpine",
    size: "204.00 MiB",
    uptime: 68_153,
  },
  "102": {
    address: "192.168.1.105, fd00::be24:11ff:fe4a:12c6",
    cpu: 0.13,
    disk: [10.67, 185.43],
    ha: "Started",
    memory: [3.46, 64],
    os: "Alpine",
    size: "204.00 MiB",
    uptime: 68_315,
  },
  "200": {
    cpu: 3.2,
    ha: "None",
    memory: [78.59, 128],
    notes: "Builds packages at night.",
    size: "1.00 GiB",
    uptime: 0,
  },
};

/** What a guest uses. One the visitor made gets numbers that fit its settings. */
export function guestOf({ id, kind, like = "", made }: Resource) {
  if (!made) {
    return GUESTS[id];
  }
  const guest: Guest = {
    address: made.address,
    cores: made.cores,
    cpu: 3.2,
    disk: kind === "lxc" ? [10.67, made.disk * 1024] : undefined,
    ha: "None",
    memory: [made.memory * 0.614, made.memory],
    os: GUESTS[like]?.os,
    size: `${made.disk.toFixed(2)} GiB`,
    uptime: 0,
  };
  return guest;
}

/** An amount of MiB, in GiB from there on. */
export const amountOf = (mib: number) =>
  mib >= 1024 ? `${(mib / 1024).toFixed(2)} GiB` : `${mib.toFixed(2)} MiB`;

export const cpusOf = ({ cores = 1 }: Guest) =>
  `${cores} CPU${cores === 1 ? "" : "s"}`;

export const share = ([used, of]: [number, number]) => (used / of) * 100;

function statsOf(guest: Guest): Stat[] {
  const amount = ([used, of]: [number, number]) =>
    of >= 1024
      ? `${(used / 1024).toFixed(2)} of ${amountOf(of)}`
      : `${used.toFixed(2)} of ${amountOf(of)}`;
  return [
    { detail: `of ${cpusOf(guest)}`, label: "CPU", value: guest.cpu },
    {
      detail: amount(guest.memory),
      label: "Memory",
      value: share(guest.memory),
    },
    guest.disk
      ? {
          detail: amount(guest.disk),
          label: "Boot disk",
          value: share(guest.disk),
        }
      : { detail: "0.13 of 1.92 GiB", label: "Host memory", value: 6.72 },
  ];
}

export function plotsOf({ cpu, memory: [used, of] }: Guest): Plot[] {
  const top = Math.max(1, Math.ceil(cpu * 1.5));
  return [
    {
      digits: 2,
      step: top / 5,
      steps: 5,
      title: "CPU usage",
      unit: "%",
      waves: [{ base: cpu, name: "CPU usage", spread: cpu * 0.5 }],
    },
    {
      step: of / 4,
      steps: 4,
      title: "Memory usage",
      unit: " MiB",
      waves: [{ base: used, name: "Used", spread: used * 0.06 }],
    },
    {
      step: 0.2,
      steps: 6,
      title: "Network traffic",
      unit: " KB/s",
      waves: [
        { base: 0.8, name: "Incoming", spread: 0.3 },
        { base: 0.06, name: "Outgoing", spread: 0.08 },
      ],
    },
    {
      step: 10,
      steps: 6,
      title: "Disk IO",
      unit: " B/s",
      waves: [
        { base: 0.4, name: "Reads", spread: 0.8 },
        { base: 5.5, bump: [22, 25, 34], name: "Writes", spread: 6 },
      ],
    },
  ];
}

function factsOf(
  item: Resource,
  guest: Guest,
  started: boolean
): [string, ReactNode][] {
  if (!item.running) {
    return [
      ["Node", "pt-test"],
      ["HA state", guest.ha],
      ["CPU", `${guest.cores ?? 1} core${(guest.cores ?? 1) === 1 ? "" : "s"}`],
      ["Memory", amountOf(guest.memory[1])],
      ["Boot disk", guest.size],
    ];
  }
  const rows: [string, ReactNode][] = [
    ["Uptime", <Uptime key={item.id} from={started ? 0 : guest.uptime} />],
    ["Node", "pt-test"],
    ["HA state", guest.ha],
  ];
  if (item.kind === "lxc") {
    rows.push(["Unprivileged", "Yes"], ["OS type", guest.os]);
  } else {
    rows.push(["Boot disk", guest.size]);
  }
  rows.push(["IP address", guest.address ?? "No guest agent configured"]);
  return rows;
}

/** A guest that is off: what it needs is a Start button. */
export function Stopped({ item }: { item: Resource }) {
  const { power } = useDemo();
  return (
    <EmptyCard
      icon="power"
      title={`${item.name} is stopped`}
      hint="Start it to see usage and open the console."
    >
      <button
        type="button"
        onClick={() => power(item.id, true)}
        className="lp-btn lg"
      >
        <Icon name="play" size={14} />
        Start
      </button>
    </EmptyCard>
  );
}

/** A container's or virtual machine's Summary tab. */
export function GuestSummary({ item }: { item: Resource }) {
  const toast = useToast();
  const { tasks } = useDemo();
  const guest = guestOf(item);
  if (!guest) {
    return null;
  }
  const [every, setEvery] = useState(false);
  const started = tasks.some(
    ([start, , text]) =>
      text.includes(` ${item.id} - Start`) && !start.startsWith("Dec 22 10:")
  );
  return (
    <div className="lp-summary">
      {item.running ? (
        <div className="grid gap-5 sm:grid-cols-3">
          {statsOf(guest).map((stat) => (
            <StatCard key={stat.label} {...stat} />
          ))}
        </div>
      ) : (
        <Stopped item={item} />
      )}
      <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
        <Card
          title={item.kind === "lxc" ? "Container details" : "VM details"}
          action={
            item.running &&
            guest.address && (
              <button
                type="button"
                aria-expanded={every}
                onClick={() => setEvery(!every)}
                className="lp-btn ghost sm flush"
              >
                All addresses
              </button>
            )
          }
        >
          <Details rows={factsOf(item, guest, started)} />
          {every && (
            <p className="mt-3 border-t border-(--hairline) pt-3 font-mono text-[13px] text-(--subtle)">
              fd00::be24:11ff:fe4a:12c6
              <br />
              fe80::be24:11ff:fe4a:12c6
            </p>
          )}
        </Card>
        <Card
          title="Notes"
          action={
            <button
              type="button"
              onClick={() => toast("Edit is off in the demo.")}
              className="lp-btn ghost sm flush"
            >
              Edit
            </button>
          }
        >
          {guest.notes ?? (
            <span className="text-(--subtle)">No notes yet.</span>
          )}
        </Card>
      </div>
      {item.running && <Usage plots={plotsOf(guest)} seed={item.vmid} />}
    </div>
  );
}
