"use client";
import { useEffect, useRef, useState } from "react";

import { Icon } from "./icon";
import { Segmented } from "./segmented";
import { useDemo } from "./state";
import { keepSelection } from "./table";

const TASK_COLUMNS: [name: string, width: number][] = [
  ["Start time", 152],
  ["End time", 144],
  ["Node", 96],
  ["User name", 104],
  ["Description", 0],
  ["Status", 336],
  ["", 58],
];

const LOG_COLUMNS: [name: string, width: number][] = [
  ["Time", 152],
  ["Node", 96],
  ["Service", 120],
  ["User name", 104],
  ["Message", 0],
  ["Severity", 336],
  ["", 58],
];

/** "VM/CT 100 - Console" as the closed bar words it: "VM/CT 100 console". */
const shortName = (text: string) =>
  text.replace(/ - (\w)/, (_, letter: string) => ` ${letter.toLowerCase()}`);

function Grid({ log }: { log: boolean }) {
  const { tasks, show } = useDemo();
  return (
    <div className="min-h-0 flex-1 overflow-auto bg-(--base)">
      <table className="lp-grid">
        <colgroup>
          {(log ? LOG_COLUMNS : TASK_COLUMNS).map(([name, width]) => (
            <col key={name} style={width ? { width } : undefined} />
          ))}
        </colgroup>
        <thead>
          <tr>
            {(log ? LOG_COLUMNS : TASK_COLUMNS).map(([name]) => (
              <th key={name}>{name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tasks.map(([start, end, text], i) => (
            <tr
              key={tasks.length - i}
              onMouseDown={keepSelection}
              onDoubleClick={() => {
                if (!log) {
                  show({ end, kind: "task", start, text });
                }
              }}
            >
              <td className="lp-sub tabular-nums">{start}</td>
              {!log && <td className="lp-sub tabular-nums">{end}</td>}
              <td className="lp-sub">pt-test</td>
              {log && <td className="lp-sub">pvedaemon</td>}
              <td className="lp-sub">root@pam</td>
              <td className="tabular-nums">
                {log ? `end task ${text}` : text}
              </td>
              <td>
                <span className="flex items-center gap-2">
                  <i className="lp-dot on" />
                  <span className="lp-sub">{log ? "Info" : "OK"}</span>
                </span>
              </td>
              <td>
                {!log && (
                  <button
                    type="button"
                    aria-label={`Open ${text}`}
                    onClick={() => show({ end, kind: "task", start, text })}
                    className="lp-btn ghost sm square text-(--subtle)"
                  >
                    <Icon name="caretRight" size={12} />
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The task list docked under the page (components/_bars.scss): a 48px bar with the newest task, or the list itself. */
export function Tasks() {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState("Tasks");
  const toggle = useRef<HTMLButtonElement>(null);
  const moved = useRef(false);
  useEffect(() => {
    if (moved.current) {
      toggle.current?.focus({ preventScroll: true });
    }
  }, [open]);
  const show = (opened: boolean) => {
    moved.current = true;
    setOpen(opened);
  };
  const { tasks } = useDemo();
  const [start = "", , newest = ""] = tasks[0] ?? [];
  const time = start.slice(7, 12);
  if (!open) {
    return (
      <section aria-label="Tasks" className="shrink-0 max-md:hidden">
        <button
          ref={toggle}
          type="button"
          aria-expanded={false}
          onClick={() => show(true)}
          className="lp-tasks-bar"
        >
          <b className="font-medium">Tasks</b>
          <span className="last">
            <i className="lp-dot on" />
            <span className="truncate">{shortName(newest)}</span>
            <time className="tabular-nums">{time}</time>
          </span>
          <Icon name="caretUp" size={12} className="ml-auto text-(--subtle)" />
        </button>
      </section>
    );
  }
  return (
    <section
      aria-label="Tasks"
      className="flex h-[274px] max-h-[45%] shrink-0 flex-col max-md:hidden"
    >
      <div className="flex h-[45px] shrink-0 items-center justify-between border-t border-(--line) bg-(--canvas) px-6">
        <Segmented
          label="List"
          options={["Tasks", "Cluster log"]}
          value={list}
          onChange={setList}
        />
        <button
          ref={toggle}
          type="button"
          aria-label="Collapse"
          onClick={() => show(false)}
          className="lp-btn ghost sm square text-(--text)!"
        >
          <Icon name="caretDown" size={12} />
        </button>
      </div>
      <Grid log={list === "Cluster log"} />
    </section>
  );
}
