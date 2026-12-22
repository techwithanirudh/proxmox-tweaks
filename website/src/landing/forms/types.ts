/** Left, top, width and height, from the corner of the window's body. */
export type Box = [x: number, y: number, w: number, h: number];

/** One thing in a window, where Proxmox puts it. */
export interface Item {
  k:
    | "area"
    | "btn"
    | "check"
    | "disks"
    | "flags"
    | "grid"
    | "head"
    | "hint"
    | "label"
    | "line"
    | "note"
    | "number"
    | "password"
    | "pick"
    | "radio"
    | "set"
    | "show"
    | "tabs"
    | "tags"
    | "text";
  b: Box;
  /** The name its value is kept under. Both looks use the same one. */
  n?: string;
  l?: string;
  /** Where the label is. */
  lb?: Box;
  /** The text of a note, button or heading, or the value of a radio button. */
  t?: string;
  v?: string | 1;
  /** The grey text of an empty field. */
  h?: string;
  /** What a list offers, or the names of tabs. */
  o?: string[];
  off?: 1;
  /** Set when it can't stay empty. */
  req?: 1;
  ic?: string;
  cols?: [title: string, width: number][];
  rows?: string[][];
}

export interface Form {
  h: number;
  f: Item[];
}

export interface Win {
  t: string;
  /** The line under the title. */
  s?: string;
  w: number;
  help?: 1;
  /** Set on a window that only shows something. */
  view?: 1;
  /** Set when such a window has a Close button. */
  close?: 1;
  /** Set when it opens with its advanced fields. */
  open?: 1;
  f: Form;
  /** The same form with its advanced fields. */
  a?: Form;
  /** The forms behind the second tab and those after it. */
  tabs?: Form[];
}

export type Step = Pick<Win, "a" | "f" | "help" | "s" | "t" | "tabs">;

export type GuestKind = "CT" | "VM";

export interface Forms {
  windows: Record<string, Win | string>;
  create: Record<GuestKind, { t: string; w: number; steps: Step[] }>;
}

export type Value = string | boolean;
export type Values = Record<string, Value>;

export interface Change {
  n: string;
  label: string;
  from: Value;
  to: Value;
}

/** What the visitor saved in one window. */
export interface Edit {
  values: Values;
  changes: Change[];
  /** The names of the ticked boxes, in a window that has nothing but boxes. */
  ticked?: string[];
  /** Set when the window has one field. */
  single: boolean;
}

/** What is open over the demo. Both looks draw it. */
export type Opened =
  | { kind: "edit"; id: string }
  | { kind: "create"; guest: GuestKind }
  | { kind: "task"; text: string; start: string; end: string; output?: string }
  | { kind: "log"; name: string }
  | { kind: "request"; rows: string[][] };
