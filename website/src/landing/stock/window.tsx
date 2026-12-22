"use client";
import { useState } from "react";

import { asset } from "../../components/asset";
import type { Resource } from "../data";
import { useDemo } from "../state";
import { ToastArea, useToast } from "../toast";
import { Btn, Combo } from "./controls";
import { Create } from "./create";
import type { MenuLine } from "./data";
import { Tags } from "./grid";
import { Health } from "./health";
import { Fa } from "./icon";
import { PageView } from "./layout";
import { Search } from "./search";
import { Side } from "./side";
import { specialPage } from "./special";
import { STOCK_CSS } from "./style";
import { ItemSummary } from "./summary";
import { Tasks } from "./tasks";
import { Tree, fullName } from "./tree";

const ACCOUNT: MenuLine[] = [
  ["My Settings", "gear", 0],
  ["Password", "key", 0],
  ["TFA", "lock", 0],
  ["Color Theme", "paint-brush", 0],
  ["Language", "language", 0],
  "-",
  ["Logout", "sign-out", 0],
];
const CONSOLES: MenuLine[] = [
  ["noVNC", "novnc", 0],
  ["SPICE", "spice", 0],
  ["xterm.js", "xterm", 0],
];
const BULK: MenuLine[] = [
  ["Bulk Start", "play", 0],
  ["Bulk Shutdown", "stop", 0],
  ["Bulk Suspend", "download", 0],
];
const STOP: MenuLine[] = [
  ["Reboot", "refresh", 0],
  ["Stop", "stop", 0],
];
const STOP_MACHINE: MenuLine[] = [
  ["Reboot", "refresh", 0],
  ["Pause", "pause", 0],
  ["Hibernate", "download", 0],
  ["Stop", "stop", 0],
  ["Reset", "bolt", 0],
];
const moreOf = (running: boolean): MenuLine[] => [
  ["Clone", "clone", 0],
  ["Convert to template", "file-o", 0],
  ["Manage HA", "heartbeat", 0],
  ["Remove", "trash-o", running ? 1 : 0],
];

const titleOf = (item: Resource) => {
  const at = "on node 'pt-test'";
  switch (item.kind) {
    case "root": {
      return "Datacenter";
    }
    case "node": {
      return `Node '${item.name}'`;
    }
    case "lxc": {
      return `Container ${fullName(item)} ${at}`;
    }
    case "qemu": {
      return `Virtual Machine ${fullName(item)} ${at}`;
    }
    case "storage": {
      return `Storage '${item.name}' ${at}`;
    }
    case "pool": {
      return `Resource Pool: ${item.name}`;
    }
    default: {
      return `zone '${item.name}' ${at}`;
    }
  }
};

function GuestButtons({
  item,
  say,
}: {
  item: Resource;
  say: (name: string) => void;
}) {
  const { power, open } = useDemo();
  const running = item.running === true;
  const machine = item.kind === "qemu";
  const console_ = machine ? "console" : "consolejs";
  return (
    <>
      <Btn
        label="Start"
        icon="play"
        off={running}
        onPress={() => power(item.id, true)}
      />
      <Btn
        label="Shutdown"
        icon="power-off"
        off={!running}
        menu={machine ? STOP_MACHINE : STOP}
        onPress={() => power(item.id, false)}
        onPick={(name) => {
          if (name === "Stop") {
            power(item.id, false, "Stop");
          } else if (name === "Reboot" || name === "Reset") {
            power(item.id, true, name);
          } else {
            say(name);
          }
        }}
      />
      <Btn
        label="Console"
        icon="terminal"
        menu={CONSOLES}
        onPress={() => open(console_)}
        onPick={() => open(console_)}
      />
      <span className="edge">
        <Btn label="More" menu={moreOf(running)} onPick={say} />
      </span>
    </>
  );
}

/** The bar over a page: what is chosen, and what can be done with it. */
function TitleBar({ item }: { item: Resource }) {
  const { open } = useDemo();
  const toast = useToast();
  const say = (name: string) => toast(`${name} is off in the demo.`);
  const guest = item.kind === "lxc" || item.kind === "qemu";
  return (
    <header className="st-titlebar">
      <h2>{titleOf(item)}</h2>
      {guest && (
        <span className="tags">
          {item.tags ? (
            <Tags tags={item.tags} />
          ) : (
            <span className="opacity-50">No Tags</span>
          )}
          <button
            type="button"
            aria-label="Edit tags"
            onClick={() => say("Edit Tags")}
          >
            <Fa name="pencil" />
          </button>
        </span>
      )}
      <span className="flex-1" />
      {guest && <GuestButtons item={item} say={say} />}
      {item.kind === "node" && (
        <>
          <Btn label="Reboot" icon="undo" onPress={() => say("Reboot")} />
          <Btn
            label="Shutdown"
            icon="power-off"
            onPress={() => say("Shutdown")}
          />
          <Btn
            label="Shell"
            icon="terminal"
            menu={CONSOLES}
            onPress={() => open("jsconsole")}
            onPick={() => open("jsconsole")}
          />
        </>
      )}
      {(item.kind === "node" || item.kind === "root") && (
        <Btn label="Bulk Actions" icon="ellipsis-v" menu={BULK} onPick={say} />
      )}
      <Btn
        label="Help"
        icon="question-circle"
        look="inline"
        onPress={() => say("Help")}
      />
    </header>
  );
}

function Content({ item, page }: { item: Resource; page: string }) {
  if (page === "summary") {
    return item.kind === "root" ? (
      <Health />
    ) : (
      <ItemSummary key={item.id} item={item} />
    );
  }
  return (
    specialPage(item, page) ?? (
      <PageView key={`${item.id}#${page}`} id={item.id} page={page} />
    )
  );
}

function TopBar({ onCreate }: { onCreate: (kind: "VM" | "CT") => void }) {
  const toast = useToast();
  const say = (name: string) => toast(`${name} is off in the demo.`);
  return (
    <header className="st-top">
      <img
        src={asset("proxmox-logo.svg")}
        alt="Proxmox"
        width={200}
        height={33}
        draggable={false}
      />
      <span className="version">Virtual Environment 9.3.1</span>
      <Search />
      <Btn
        label="Documentation"
        icon="book"
        look="inline"
        onPress={() => say("Documentation")}
      />
      <Btn
        label="Create VM"
        icon="desktop"
        look="primary"
        onPress={() => onCreate("VM")}
      />
      <Btn
        label="Create CT"
        icon="cube"
        look="primary"
        onPress={() => onCreate("CT")}
      />
      <Btn
        label="root@pam"
        icon="user"
        look="account"
        menu={ACCOUNT}
        onPick={say}
      />
    </header>
  );
}

function Frame() {
  const { item, page } = useDemo();
  const toast = useToast();
  const [creating, setCreating] = useState<"VM" | "CT" | null>(null);
  const [logs, setLogs] = useState(true);
  return (
    <div className="st" data-logs={logs}>
      <TopBar onCreate={setCreating} />
      <div className="st-west">
        <div className="flex justify-between">
          <Combo
            label="View"
            value="Server View"
            options={["Server View"]}
            width={270}
          />
          <Btn
            label=""
            icon="gear"
            look="gear"
            onPress={() => toast("Tree settings are off in the demo.")}
          />
        </div>
        <Tree />
      </div>
      <main className="st-center">
        <TitleBar item={item} />
        <div className="st-body">
          <Side key={item.kind + (item.id === "local")} />
          <div className="st-content">
            <Content item={item} page={page} />
          </div>
        </div>
      </main>
      <button
        type="button"
        aria-label={logs ? "Hide the log" : "Show the log"}
        aria-expanded={logs}
        onClick={() => setLogs(!logs)}
        className="st-handle"
      />
      {logs && <Tasks />}
      {creating && <Create kind={creating} onClose={() => setCreating(null)} />}
    </div>
  );
}

/** Proxmox VE as it comes, to click through beside the restyled page. */
export default function StockWindow() {
  return (
    <ToastArea>
      <style>{STOCK_CSS}</style>
      <div className="st-scroll">
        <Frame />
      </div>
    </ToastArea>
  );
}
