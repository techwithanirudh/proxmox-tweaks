"use client";
import { useState } from "react";

import { EmptyCard, PageBar } from "./blocks";
import type { Resource } from "./data";
import { Stopped } from "./guest";
import { FirewallLog, LogView } from "./log";
import { Terminal } from "./terminal";
import { useToast } from "./toast";

function Ceph() {
  const toast = useToast();
  return (
    <div className="flex h-full items-center justify-center p-6">
      <EmptyCard
        bare
        icon="hardDrives"
        title="Ceph is not installed on this node"
        hint="Would you like to install it now?"
      >
        <button
          type="button"
          onClick={() => toast("Install Ceph is off in the demo.")}
          className="lp-btn lg"
        >
          Install Ceph
        </button>
      </EmptyCard>
    </div>
  );
}

export const ANSWERS: Record<string, string> = {
  help: "info status -- show the current VM status (running|paused)\ninfo version -- show the version of QEMU",
  "info status": "VM status: running",
  "info version": "11.0.2pve-qemu-kvm_11.0.2-1",
};

function Monitor() {
  const [lines, setLines] = useState(["Type 'help' for help."]);
  return (
    <div className="lp-page">
      <div className="lp-part grow">
        <PageBar title="Monitor" />
        <div className="lp-monitor">
          <pre role="log">{lines.join("\n")}</pre>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const field = event.currentTarget.elements[0] as HTMLInputElement;
              const command = field.value.trim();
              if (command) {
                const answer =
                  ANSWERS[command] ?? `unknown command: '${command}'`;
                setLines([...lines, `# ${command}`, answer]);
                field.value = "";
              }
            }}
          >
            <span aria-hidden="true">#</span>
            <input
              aria-label="Monitor command"
              autoComplete="off"
              spellCheck={false}
              placeholder="Type a command, such as info status"
            />
          </form>
        </div>
      </div>
    </div>
  );
}

const CONSOLES = new Set(["jsconsole", "consolejs", "console"]);

export const isConsole = (page: string) => CONSOLES.has(page);

/** The pages that aren't tables: consoles, logs, the monitor and Ceph. */
export function SpecialPage({ item, page }: { item: Resource; page: string }) {
  if (isConsole(page)) {
    return item.running ? (
      <Terminal key={item.id} host={item.name} />
    ) : (
      <div className="p-6">
        <Stopped item={item} />
      </div>
    );
  }
  if (page === "syslog" || page === "firewall-fwlog") {
    return (
      <div className="flex h-full flex-col px-6 pt-6 pb-4">
        {page === "syslog" ? (
          <LogView grow />
        ) : (
          <FirewallLog
            title={item.kind === "node" ? "Log" : "Firewall log"}
            text={
              item.kind === "node"
                ? "0 5 - 22/Dec/2026:00:36:51 +0000 starting pvefw logger"
                : undefined
            }
          />
        )}
      </div>
    );
  }
  return page === "monitor" ? <Monitor /> : <Ceph />;
}

export const isSpecial = (page: string) =>
  isConsole(page) ||
  page.startsWith("ceph") ||
  page === "syslog" ||
  page === "firewall-fwlog" ||
  page === "monitor";
