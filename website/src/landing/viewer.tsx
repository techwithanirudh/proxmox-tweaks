"use client";
import { useState } from "react";

import { useLook } from "./forms/look";
import type { Opened } from "./forms/types";
import { linesOf, outputOf, statusOf } from "./forms/viewed";
import type { Viewed } from "./forms/windows";
import { Icon } from "./icon";
import { LogView } from "./log";
import { useToast } from "./toast";

function Pairs({ rows }: { rows: string[][] }) {
  return (
    <dl className="fx-pairs">
      {rows.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Task({ task }: { task: Extract<Opened, { kind: "task" }> }) {
  const { Choice } = useLook();
  const toast = useToast();
  const [tab, setTab] = useState("Output");
  return (
    <div className="fx-view">
      <div className="bar">
        <Choice
          label="Pages"
          options={["Output", "Status"]}
          value={tab}
          onChange={setTab}
        />
        <button type="button" disabled className="lp-btn">
          Stop
        </button>
        <button
          type="button"
          onClick={() => toast("Download is off in the demo.")}
          className="lp-btn"
        >
          <Icon name="download" />
          Download
        </button>
      </div>
      {tab === "Output" ? (
        <pre role="log" className="fx-log lp-fade">
          {outputOf(task)}
        </pre>
      ) : (
        <Pairs rows={statusOf(task)} />
      )}
    </div>
  );
}

const lowerAction = (text: string) =>
  text.replace(/ - (\w)/, (_, letter: string) => ` - ${letter.toLowerCase()}`);

/** The task viewer, a service's log, and one request of the access log. */
export function RestyledViewer({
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
        title={`Task viewer: ${lowerAction(opened.text)}`}
        width={880}
        height={432}
        onClose={onClose}
      >
        <Task task={opened} />
      </Shell>
    );
  }
  if (opened.kind === "log") {
    return (
      <Shell
        title={`System log: ${opened.name}`}
        width={880}
        height={532}
        onClose={onClose}
      >
        <div className="fx-view log">
          <LogView grow title="" lines={linesOf(opened.name)} />
        </div>
      </Shell>
    );
  }
  return (
    <Shell title="Request" width={700} close onClose={onClose}>
      <div className="fx-view">
        <Pairs rows={opened.rows} />
      </div>
    </Shell>
  );
}
