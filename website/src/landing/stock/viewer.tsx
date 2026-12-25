"use client";
import { useState } from "react";

import { useLook } from "../forms/look";
import type { Opened } from "../forms/types";
import { linesOf, outputOf, statusOf } from "../forms/viewed";
import type { Viewed } from "../forms/windows";
import { useToast } from "../toast";
import { Btn } from "./controls";
import { Log } from "./special";

function Pairs({ rows }: { rows: string[][] }) {
  return (
    <div role="table" className="fx-rows">
      {rows.map(([name = "", value]) => (
        <div key={name} role="row">
          <span role="cell">
            {name.replace(/ [tv]/, (at) => at.toUpperCase())}
          </span>
          <span role="cell">{value}</span>
        </div>
      ))}
    </div>
  );
}

function Task({ task }: { task: Extract<Opened, { kind: "task" }> }) {
  const { Choice } = useLook();
  const toast = useToast();
  const [tab, setTab] = useState("Output");
  const output = tab === "Output";
  return (
    <div className="fx-view">
      <Choice
        label="Pages"
        options={["Output", "Status"]}
        value={tab}
        onChange={setTab}
      />
      <div className="st-bar">
        <Btn label="Stop" off />
        <span className="flex-1" />
        {output && (
          <Btn
            label="Download"
            icon="download"
            onPress={() => toast("Download is off in the demo.")}
          />
        )}
      </div>
      {output ? (
        <pre role="log" className="st-log firewall">
          {outputOf(task)}
        </pre>
      ) : (
        <Pairs rows={statusOf(task)} />
      )}
    </div>
  );
}

/** The task viewer, a service's log, and one request of the access log. */
export function StockViewer({
  opened,
  onClose,
}: {
  opened: Viewed;
  onClose: () => void;
}) {
  const { Shell } = useLook();
  if (opened.kind === "task") {
    return (
      <Shell
        title={`Task viewer: ${opened.text}`}
        width={800}
        height={463}
        onClose={onClose}
      >
        <Task task={opened} />
      </Shell>
    );
  }
  if (opened.kind === "log") {
    return (
      <Shell
        title={`System Log: ${opened.name}`}
        width={800}
        height={563}
        onClose={onClose}
      >
        <div className="fx-view">
          <Log lines={linesOf(opened.name)} />
        </div>
      </Shell>
    );
  }
  return (
    <Shell title="Request" width={700} close onClose={onClose}>
      <Pairs rows={opened.rows} />
    </Shell>
  );
}
