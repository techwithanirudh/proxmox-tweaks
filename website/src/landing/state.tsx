"use client";
import { createContext, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { RESOURCES, ROOT, TASKS } from "./data";
import type { Resource, Task } from "./data";
import type { Edit, Opened, Values } from "./forms/types";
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
  /** The window over the page, and what is typed in it. */
  opened: Opened | null;
  draft: Values;
  show: (window: Opened | null) => void;
  change: (values: Values) => void;
  /** What the visitor saved, by window. */
  edits: Record<string, Edit>;
  save: (id: string, edit: Edit) => void;
  /** Adds a new guest, and shows the task that made it. */
  add: (guest: Resource, edits: Record<string, Edit>, output: string) => void;
}

const still = () => {};

const State = createContext<Demo>({
  add: still,
  change: still,
  draft: {},
  edits: {},
  item: ROOT,
  open: still,
  opened: null,
  page: "summary",
  power: still,
  resources: RESOURCES,
  save: still,
  select: still,
  show: still,
  tasks: TASKS,
});

/** What is open in the demo. The stock and the restyled view share it, so switching between them compares one page. */
export const useDemo = () => useContext(State);

const stamp = () => {
  const now = new Date();
  const month = now.toLocaleString("en-US", { month: "short" });
  return `${month} ${String(now.getDate()).padStart(2, "0")} ${now.toTimeString().slice(0, 8)}`;
};

const titleOf = ({ id, kind }: Resource, name: string) =>
  `${kind === "qemu" ? "VM" : "CT"} ${id} - ${name}`;

/** A guest under the name the visitor gave it in its settings. */
function named(item: Resource, edits: Record<string, Edit>): Resource {
  const { name, hostname } = {
    ...edits[`${item.id}#options#0#0`]?.values,
    ...edits[`${item.id}#dns#0#0`]?.values,
  };
  const given = item.kind === "qemu" ? name : hostname;
  return item.vmid && given ? { ...item, name: String(given) } : item;
}

/** The open window. What is typed in it is dropped when it closes. */
function useOpened() {
  const [opened, setOpened] = useState<Opened | null>(null);
  const [draft, setDraft] = useState<Values>({});
  const [edits, setEdits] = useState<Record<string, Edit>>({});
  return useMemo(() => {
    const show = (next: Opened | null) => {
      setDraft({});
      setOpened(next);
    };
    return {
      change: (values: Values) => setDraft((old) => ({ ...old, ...values })),
      draft,
      edits,
      keep: (more: Record<string, Edit>) =>
        setEdits((old) => ({ ...old, ...more })),
      opened,
      show,
    };
  }, [opened, draft, edits]);
}

export function DemoState({ children }: { children: ReactNode }) {
  const [selected, setSelected] = useState("pt-test");
  const [page, setPage] = useState("summary");
  const [running, setRunning] = useState<Record<string, boolean>>({});
  const [added, setAdded] = useState<Task[]>([]);
  const [made, setMade] = useState<Resource[]>([]);
  const window = useOpened();

  const value = useMemo<Demo>(() => {
    const resources = [...RESOURCES, ...made].map((item) => ({
      ...named(item, window.edits),
      ...(item.id in running && { running: running[item.id] }),
    }));
    const find = (id: string) =>
      resources.find((item) => item.id === id) ?? ROOT;
    const log = (...names: string[]) => {
      const time = stamp();
      setAdded([...names.map((name): Task => [time, time, name]), ...added]);
      return time;
    };
    return {
      ...window,
      add: (guest, edits, output) => {
        const text = titleOf(guest, "Create");
        const time = guest.running
          ? log(titleOf(guest, "Start"), text)
          : log(text);
        setMade([...made, guest]);
        window.keep(edits);
        window.show({ end: time, kind: "task", output, start: time, text });
      },
      item: find(selected),
      open: setPage,
      page,
      power: (id, on, name = on ? "Start" : "Shutdown") => {
        setRunning({ ...running, [id]: on });
        log(titleOf(find(id), name));
      },
      resources,
      save: (id, edit) => {
        window.keep({ [id]: edit });
        window.show(null);
      },
      select: (id) => {
        setSelected(id);
        setPage(pageFor(find(id), page));
      },
      tasks: [...added, ...TASKS],
    };
  }, [selected, page, running, added, made, window]);

  return <State.Provider value={value}>{children}</State.Provider>;
}
