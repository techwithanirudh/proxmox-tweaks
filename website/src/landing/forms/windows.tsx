"use client";
import { useState } from "react";
import type { ReactNode } from "react";

import { useDemo } from "../state";
import type { Book } from "./book";
import { confirmRows, guestFrom } from "./guest";
import type { Steps } from "./guest";
import { Look, useLook } from "./look";
import type { LookParts } from "./look";
import type { GuestKind, Opened, Step } from "./types";
import { editOf, stateOf, useForm } from "./use";
import { FormView } from "./view";

export type Viewed = Exclude<Opened, { kind: "create" | "edit" }>;

/** Draws what only shows something: a task, a log or a request. */
export type Viewer = (props: {
  opened: Viewed;
  onClose: () => void;
}) => ReactNode;

function EditWindow({ id, book }: { id: string; book: Book }) {
  const { edits, resources, save, show, change, draft } = useDemo();
  const { Shell } = useLook();
  const win = book.open(id, resources);
  const state = useForm(win ?? { f: { f: [], h: 0 } }, edits[id]?.values);
  if (!win) {
    return null;
  }
  const { changed, more, valid } = state;
  const cleared = Object.fromEntries(
    Object.keys(draft)
      .filter((name) => !name.startsWith("#"))
      .map((name) => [name, state.first[name] ?? ""])
  );
  return (
    <Shell
      title={win.t}
      note={win.s}
      width={win.w}
      help={win.help === 1}
      close={win.close === 1}
      more={more}
      reset={
        win.view ? undefined : { off: !changed, press: () => change(cleared) }
      }
      main={
        win.view
          ? undefined
          : {
              kind: "save",
              off: !(changed && valid),
              press: () => save(id, editOf(win, state.get)),
            }
      }
      onClose={() => show(null)}
    >
      <FormView state={state} />
    </Shell>
  );
}

/** The next number no guest has. */
const freeId = (taken: Set<string>) => {
  let id = 100;
  while (taken.has(String(id))) {
    id += 1;
  }
  return String(id);
};

/** The last step, with the settings as they are now. */
const listed = (step: Step, rows: string[][]): Step => ({
  ...step,
  f: {
    ...step.f,
    f: step.f.f.map((item) => (item.k === "grid" ? { ...item, rows } : item)),
  },
});

function CreateWindow({ guest, book }: { guest: GuestKind; book: Book }) {
  const { add, change, draft, resources, show } = useDemo();
  const { Shell, stock } = useLook();
  const { t: title, w: width, steps } = book.create[guest];
  const [vmid] = useState(() =>
    freeId(new Set(resources.map((item) => item.id)))
  );
  const at = Number(draft["#step"] ?? 0);
  const reached = Number(draft["#reached"] ?? 0);
  const states: Steps = Object.fromEntries(
    steps.map((step) => [
      step.t,
      stateOf({
        change,
        draft,
        prefix: `${step.t}:`,
        resources,
        saved: step.t === "General" ? { vmid } : undefined,
        source: step,
      }),
    ])
  );
  const step = steps[at];
  const state = states[step?.t ?? ""];
  if (!step || !state) {
    return null;
  }
  const last = at === steps.length - 1;
  const shown = last
    ? listed(step, confirmRows(guest, states, stock ? "" : "None"))
    : step;
  const go = (to: number) =>
    change({ "#reached": String(Math.max(reached, to)), "#step": String(to) });
  // a wizard keeps this switch on every step. The script leaves it out on the last
  const more = {
    on: draft["#more"] === true,
    set: (on: boolean) => change({ "#more": on }),
  };
  const finish = () => {
    const { item, edits, output } = guestFrom(guest, states, book);
    add(item, edits, output);
  };
  return (
    <Shell
      title={title}
      note={step.s}
      width={width}
      help={step.help === 1}
      more={state.more ?? (last && !stock ? undefined : more)}
      steps={{
        at,
        go,
        names: steps.map(({ t }) => t),
        reach: state.valid ? Math.max(reached, at + 1) : at,
      }}
      back={{ off: at === 0, press: () => go(at - 1) }}
      main={{
        kind: last ? "create" : "next",
        off: !state.valid,
        press: last ? finish : () => go(at + 1),
      }}
      onClose={() => show(null)}
    >
      <FormView
        key={step.t}
        state={last ? { ...state, form: shown.f } : state}
      />
    </Shell>
  );
}

/** The window that is open over the demo, as one look draws it. */
export function Windows({
  look,
  book,
  css,
  Viewer: View,
}: {
  look: LookParts;
  book: Book;
  css: string;
  Viewer: Viewer;
}) {
  const { opened, show } = useDemo();
  let window: ReactNode = null;
  if (opened?.kind === "edit") {
    window = <EditWindow key={opened.id} id={opened.id} book={book} />;
  } else if (opened?.kind === "create") {
    window = (
      <CreateWindow key={opened.guest} guest={opened.guest} book={book} />
    );
  } else if (opened) {
    window = <View opened={opened} onClose={() => show(null)} />;
  }
  return (
    <Look value={look}>
      <style>{css}</style>
      <div className={look.stock ? "contents" : "fx contents"}>{window}</div>
    </Look>
  );
}
