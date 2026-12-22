"use client";
import { useEffect, useRef, useState } from "react";

import { LOG_LINES } from "../data";
import type { Resource } from "../data";
import { useLive } from "../log";
import { ANSWERS, isConsole } from "../special";
import { useDemo } from "../state";
import { Terminal } from "../terminal";
import { useToast } from "../toast";
import { Bar } from "./bar";
import { BoxPanel } from "./box";
import { Btn } from "./controls";
import type { Field, Tool } from "./data";
import { Fa } from "./icon";

/** The fields for a time span. A firewall's log takes a time of day too. */
const dates = (off: boolean, times: boolean): Tool[] =>
  (["Since", "Until"] as const).flatMap((name) => {
    const day: Field = {
      k: "date",
      l: `${name}:`,
      v: name === "Since" ? "2026-12-19" : "2026-12-22",
      w: name === "Since" ? 215 : 208,
      ...(off && { off: 1 }),
    };
    const time: Field = {
      ...day,
      k: "time",
      l: undefined,
      ph: `${name} time`,
      v: "11:01",
      w: 80,
    };
    return times ? [{ f: day }, { f: time }] : [{ f: day }];
  });

/** The system log, or a firewall's. Live Mode follows it. */
export function Log({
  firewall = false,
  text,
  lines: fixed,
}: {
  firewall?: boolean;
  text?: string;
  /** Shows these in place of the node's log. */
  lines?: [time: string, source: string, text: string][];
}) {
  const [mode, setMode] = useState("Live Mode");
  const [query, setQuery] = useState("");
  const live = mode === "Live Mode";
  const extra = useLive(live && !firewall && !fixed);
  const box = useRef<HTMLDivElement>(null);
  const lines = firewall ? [] : [...(fixed ?? LOG_LINES), ...extra];
  useEffect(() => {
    const el = box.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [extra.length]);
  const tools: Tool[] = [
    "->",
    { seg: ["Live Mode", "Select Timespan"] },
    ...dates(live, firewall),
    { b: "Update", ...(live && { off: 1 }) },
    ...(firewall ? [] : [{ b: "Filter", i: "filter" }]),
  ];
  return (
    <section className="st-panel" style={{ flex: "1 1 0" }}>
      <Bar
        tools={tools}
        state={{
          onQuery: setQuery,
          onSegment: setMode,
          query,
          ready: false,
          segment: mode,
        }}
      />
      <div
        ref={box}
        role="log"
        aria-label="Log"
        tabIndex={0}
        className={`st-log ${firewall ? "firewall" : ""}`}
      >
        {firewall && <p>{text ?? "no content"}</p>}
        {lines.map(([time, source, message], i) => (
          <p
            key={`${time}-${i}`}
            className={source.startsWith("pvestatd") ? "warning" : ""}
          >
            {`${time} pt-test ${source}: ${message}`}
          </p>
        ))}
      </div>
    </section>
  );
}

function Monitor() {
  const [lines, setLines] = useState(["Type 'help' for help."]);
  return (
    <div className="st-monitor">
      <pre role="log">{lines.join("\n")}</pre>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const field = event.currentTarget.elements[0] as HTMLInputElement;
          const command = field.value.trim();
          if (command) {
            const answer = ANSWERS[command] ?? `unknown command: '${command}'`;
            setLines([...lines, `# ${command}`, answer]);
            field.value = "";
          }
        }}
      >
        <input
          aria-label="Monitor command"
          autoComplete="off"
          spellCheck={false}
        />
      </form>
    </div>
  );
}

const CONTROLS = {
  Fullscreen:
    "M3.5 1h9A2.5 2.5 0 0 1 15 3.5v9a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 1 12.5v-9A2.5 2.5 0 0 1 3.5 1zM9 4h3v3M12 4 9.3 6.7M7 12H4V9m0 3 2.7-2.7",
  Settings: "gear",
  Power: "M5 4a5.6 5.6 0 1 0 6 0M8 1v7",
};

function Stroke({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 16 16" width="19" height="19" aria-hidden="true">
      <path d={path} fill="none" stroke="currentColor" strokeWidth="1.7" />
    </svg>
  );
}

/** The bar noVNC keeps at the left edge. */
function Control() {
  const toast = useToast();
  return (
    <div role="toolbar" aria-label="noVNC" className="control">
      <strong aria-hidden="true">
        no<b>VNC</b>
      </strong>
      {Object.entries(CONTROLS).map(([name, path]) => (
        <button
          key={name}
          type="button"
          aria-label={name}
          onClick={() => toast(`${name} is off in the demo.`)}
        >
          {path === "gear" ? <Fa name="gear" /> : <Stroke path={path} />}
        </button>
      ))}
    </div>
  );
}

/** What the console shows for a guest that is off. */
function NotRunning({ item }: { item: Resource }) {
  const { power } = useDemo();
  return (
    <div className={`st-vnc ${item.kind}`}>
      {item.kind === "qemu" && <Control />}
      <p>Guest not running</p>
      <button type="button" onClick={() => power(item.id, true)}>
        <span>
          <Stroke path={CONTROLS.Power} />
          Start Now
        </span>
      </button>
    </div>
  );
}

function Ceph() {
  const toast = useToast();
  return (
    <div className="st-ceph">
      <div className="behind" aria-hidden="true">
        <BoxPanel title="Health" height={189}>
          <div>
            <h4>Status</h4>
            <Fa name="question-circle" className="dim" />
            <p>Ceph Version:</p>
          </div>
          <div className="st-grid">
            <div className="empty">No Warnings/Errors</div>
          </div>
        </BoxPanel>
        {[
          ["Status", ["OSDs", "", "PGs"], 204] as const,
          [
            "Services",
            ["Monitors", "Managers", "Metadata Servers"],
            90,
          ] as const,
        ].map(([title, names, height]) => (
          <BoxPanel key={title} title={title} height={height}>
            {names.map((name) => (
              <h4 key={name}>{name}</h4>
            ))}
          </BoxPanel>
        ))}
      </div>
      <div className="ask">
        <p>
          Ceph is not installed on this node.
          <br />
          Would you like to install it now?
        </p>
        <Btn
          label="Install Ceph"
          look="primary"
          onPress={() => toast("Install Ceph is off in the demo.")}
        />
      </div>
    </div>
  );
}

function Support() {
  return (
    <div className="st-support">
      <h1>No valid subscription</h1>
      <p>
        You do not have a valid subscription for this server. Please visit{" "}
        <a
          href="https://www.proxmox.com/en/proxmox-virtual-environment/pricing"
          target="_blank"
          rel="noreferrer"
        >
          www.proxmox.com
        </a>{" "}
        to get a list of available options.
      </p>
    </div>
  );
}

/** The pages that aren't tables. Gives nothing for the others. */
export function specialPage(item: Resource, page: string) {
  if (isConsole(page)) {
    return item.running ? (
      <Terminal key={item.id} host={item.name} />
    ) : (
      <NotRunning item={item} />
    );
  }
  if (page === "syslog" || page === "firewall-fwlog") {
    return (
      <Log
        key={page}
        firewall={page !== "syslog"}
        text={
          item.kind === "node"
            ? "0 5 - 22/Dec/2026:00:36:51 +0000 starting pvefw logger"
            : undefined
        }
      />
    );
  }
  if (page === "monitor") {
    return <Monitor />;
  }
  if (page.startsWith("ceph")) {
    return <Ceph />;
  }
  return item.kind === "root" && page === "support" ? <Support /> : null;
}
