"use client";
import { useState } from "react";

import { useDemo } from "../state";
import type { Column, Row } from "./data";
import { textOf } from "./data";
import { Grid } from "./grid";

const TASK_COLUMNS: Column[] = [
  { s: "desc", t: "Start Time", w: 150 },
  { t: "End Time", w: 150 },
  { t: "Node", w: 100 },
  { t: "User name", w: 150 },
  { f: 1, t: "Description", w: 576 },
  { t: "Status", w: 200 },
  { t: "", w: 30 },
];

const LOG_COLUMNS: Column[] = [
  { t: "Time", w: 150 },
  { t: "Node", w: 150 },
  { t: "Service", w: 100 },
  { t: "PID", w: 100 },
  { t: "User name", w: 150 },
  { t: "Severity", w: 100 },
  { f: 1, t: "Message", w: 606 },
];

const PIDS = [
  "648216",
  "599703",
  "599703",
  "648276",
  "599703",
  "648276",
  "648216",
];
const LOG: Row[] = PIDS.map((pid, i) => [
  `Dec 22 11:15:${57 - i * 2}`,
  "pt-test",
  "pvedaemon",
  pid,
  "root@pam",
  "info",
  "successful auth for user 'root@pam'",
]);

/** The panel along the bottom: what ran lately, and the cluster's log. */
export function Tasks() {
  const { tasks, show } = useDemo();
  const [log, setLog] = useState(false);
  const [chosen, setChosen] = useState("");
  const rows: Row[] = log
    ? LOG
    : tasks.map(([start, end, text]) => [
        start,
        end,
        "pt-test",
        "root@pam",
        text,
        "OK",
        { c: "mid", i: "chevron-right" },
      ]);
  const nameOf = (row: Row) =>
    Array.isArray(row) ? row.map(textOf).join(",") : "";
  return (
    <section aria-label="Log" className="st-tasks">
      <div className="st-tabs" role="tablist">
        {["Tasks", "Cluster log"].map((name, i) => (
          <button
            key={name}
            type="button"
            role="tab"
            aria-selected={log === (i === 1)}
            onClick={() => setLog(i === 1)}
          >
            {name}
          </button>
        ))}
      </div>
      <Grid
        key={String(log)}
        label={log ? "Cluster log" : "Tasks"}
        cols={log ? LOG_COLUMNS : TASK_COLUMNS}
        rows={rows}
        wide={1356}
        chosen={rows.find((row) => nameOf(row) === chosen) ?? null}
        onChoose={(row) => setChosen(nameOf(row))}
        onOpen={(row) => {
          const [start, end, text] = (!log && tasks[rows.indexOf(row)]) || [];
          if (start && end && text) {
            show({ end, kind: "task", start, text });
          }
        }}
      />
    </section>
  );
}
