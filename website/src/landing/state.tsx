"use client";
import { createContext, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { RESOURCES, ROOT, TASKS, byId } from "./data";
import type { Resource, Task } from "./data";
import { pageFor } from "./nav";

interface Demo {
  item: Resource;
  page: string;
  /** Every resource, with the guests as the visitor left them. */
  resources: Resource[];
  tasks: Task[];
  /** Opens a resource, on the page that is open now when it has one like it. */
  select: (id: string) => void;
  open: (page: string) => void;
  /** Starts or stops a guest, and logs the task. */
  power: (id: string, on: boolean, name?: string) => void;
}

const still = () => {};

const State = createContext<Demo>({
  item: ROOT,
  open: still,
  page: "summary",
  power: still,
  resources: RESOURCES,
  select: still,
  tasks: TASKS,
});

/** What is open in the demo. The stock and the restyled view share it, so switching between them compares one page. */
export const useDemo = () => useContext(State);

const stamp = () => {
  const now = new Date();
  const month = now.toLocaleString("en-US", { month: "short" });
  return `${month} ${String(now.getDate()).padStart(2, "0")} ${now.toTimeString().slice(0, 8)}`;
};

export function DemoState({ children }: { children: ReactNode }) {
  const [selected, setSelected] = useState("pt-test");
  const [page, setPage] = useState("summary");
  const [running, setRunning] = useState<Record<string, boolean>>({});
  const [added, setAdded] = useState<Task[]>([]);

  const value = useMemo<Demo>(() => {
    const live = (item: Resource) =>
      item.id in running ? { ...item, running: running[item.id] } : item;
    return {
      item: live(byId(selected)),
      open: setPage,
      page,
      power: (id, on, name = on ? "Start" : "Shutdown") => {
        const { kind } = byId(id);
        const time = stamp();
        setRunning({ ...running, [id]: on });
        setAdded([
          [time, time, `${kind === "qemu" ? "VM" : "CT"} ${id} - ${name}`],
          ...added,
        ]);
      },
      resources: RESOURCES.map(live),
      select: (id) => {
        setSelected(id);
        setPage(pageFor(byId(id), page));
      },
      tasks: [...added, ...TASKS],
    };
  }, [selected, page, running, added]);

  return <State.Provider value={value}>{children}</State.Provider>;
}
