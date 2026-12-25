"use client";
import type { Resource } from "../data";
import { useDemo } from "../state";
import type { Edit, Form, Item, Value, Values, Win } from "./types";

type Source = Pick<Win, "a" | "f" | "open" | "tabs">;

const formsOf = ({ f, a, tabs = [] }: Source) => [
  f,
  ...(a ? [a] : []),
  ...tabs,
];

function startOf(item: Item): Value {
  return item.k === "check" ? item.v === 1 : String(item.v ?? "");
}

/** What every field holds when the window opens. */
export function firstValues(source: Source): Values {
  const values: Values = {};
  for (const item of formsOf(source).flatMap((form) => form.f)) {
    if (item.k === "radio") {
      if (item.n && item.v === 1) {
        values[item.n] = item.t ?? "";
      }
    } else if (item.n && !(item.n in values)) {
      values[item.n] = startOf(item);
    }
  }
  return values;
}

/** Fields that need one certain radio button. */
const NEEDS: Record<string, [name: string, value: string]> = {
  gw: ["ipv4mode", "static"],
  gw6: ["ipv6mode", "static"],
  ip: ["ipv4mode", "static"],
  ip6: ["ipv6mode", "static"],
  "iso image": ["mediaType", "use cd/dvd disc image file (iso)"],
  storage: ["mediaType", "use cd/dvd disc image file (iso)"],
};

const EDITABLE = new Set(["area", "number", "password", "pick", "text"]);

export interface FormState {
  form: Form;
  get: (name: string) => Value;
  text: (name: string) => string;
  set: (name: string, value: Value) => void;
  offOf: (item: Item) => boolean;
  badOf: (item: Item) => boolean;
  valid: boolean;
  changed: boolean;
  tab: number;
  /** Set when the form has advanced fields: whether they show, and the switch for them. */
  more?: { on: boolean; set: (on: boolean) => void };
  first: Values;
  /** The value a field has for one of a new guest's disks. */
  valueOf: (name: string, disk?: string) => Value;
}

export interface FormInput {
  source: Source;
  /** Goes before the names, where one draft holds the fields of several steps. */
  prefix?: string;
  /** Values to open with in place of the recorded ones. */
  saved?: Values;
  draft: Values;
  change: (values: Values) => void;
  resources: Resource[];
}

/** The fields of one window or step, with what is typed in them. */
export function stateOf({
  source,
  prefix = "",
  saved,
  draft,
  change,
  resources,
}: FormInput): FormState {
  const taken = (id: string) =>
    Number(id) < 100 || resources.some((item) => item.id === id);
  const first = { ...firstValues(source), ...saved };
  const disk = String(draft[`${prefix}#disk`] ?? "");
  const keyOf = (name: string, of = disk) =>
    prefix + name + (Number(of) && !name.startsWith("#") ? `@${of}` : "");
  const valueOf = (name: string, of = disk) => {
    const start = name === "deviceid" && of ? of : first[name];
    return draft[keyOf(name, of)] ?? start ?? "";
  };
  const get = (name: string) => valueOf(name);
  const text = (name: string) => String(get(name));
  const on = Boolean(draft["#more"] ?? source.open === 1);
  const tab = Number(draft[`${prefix}#tab`] ?? 0);
  const form =
    source.tabs?.[tab - 1] ?? (on ? source.a : undefined) ?? source.f;
  const offOf = (item: Item) => {
    const need = NEEDS[item.n ?? ""];
    if (need && first[need[0]]) {
      return get(need[0]) !== need[1];
    }
    if (item.n !== "nonetwork" && get("nonetwork") === true) {
      return true;
    }
    return item.off === 1;
  };
  const badOf = (item: Item) => {
    const value = text(item.n ?? "").trim();
    if (item.n === "vmid" && taken(value)) {
      return true;
    }
    if (item.n === "confirmpw" && value !== text("password")) {
      return true;
    }
    if (item.k === "number" && value && Number.isNaN(Number(value))) {
      return true;
    }
    return EDITABLE.has(item.k) && item.req === 1 && !offOf(item) && !value;
  };
  const names = new Set([
    ...Object.keys(first),
    ...Object.keys(draft)
      .filter((key) => key.startsWith(prefix))
      .map((key) => key.slice(prefix.length)),
  ]);
  return {
    badOf,
    changed: [...names].some(
      (name) => !name.startsWith("#") && get(name) !== (first[name] ?? "")
    ),
    first,
    form,
    get,
    more: source.a && {
      on,
      set: (value) => change({ "#more": value }),
    },
    offOf,
    set: (name, value) => change({ [keyOf(name)]: value }),
    tab,
    text,
    valid: !form.f.some(badOf),
    valueOf,
  };
}

/** The fields of a window. What is typed lives in the demo's state, so both looks show it. */
export function useForm(source: Source, saved?: Values) {
  const { draft, change, resources } = useDemo();
  return stateOf({ change, draft, resources, saved, source });
}

/** What to keep once a window is saved. */
export function editOf(win: Win, get: (name: string) => Value): Edit {
  const items = formsOf(win)
    .flatMap((form) => form.f)
    .filter(
      (item, i, all) =>
        item.n &&
        item.k !== "show" &&
        all.findIndex((other) => other.n === item.n) === i
    );
  const values = Object.fromEntries(items.map(({ n = "" }) => [n, get(n)]));
  const boxes = items.every((item) => item.k === "check");
  const original = firstValues(win);
  const changes = items.map(({ n = "", l = n }) => ({
    from: original[n] ?? "",
    label: l.replace(/:$/, ""),
    n,
    to: values[n] ?? "",
  }));
  return {
    changes: changes.filter(({ from, to }) => from !== to),
    single: items.length === 1,
    ticked:
      boxes && items.length > 1
        ? items.filter(({ n = "" }) => values[n]).map(({ l = "" }) => l)
        : undefined,
    values,
  };
}
