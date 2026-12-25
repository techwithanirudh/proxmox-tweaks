"use client";
import { useId, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";

import { useLook } from "./look";
import { Popup } from "./popup";
import type { Box, Item } from "./types";
import type { FormState } from "./use";

/** Where something goes. On a narrow window the styles leave these out. */
export const at = ([x, y, w, h]: Box) =>
  ({
    "--h": `${h}px`,
    "--w": `${w}px`,
    "--x": `${x}px`,
    "--y": `${y}px`,
  }) as CSSProperties;

export interface FieldProps {
  item: Item;
  state: FormState;
}

/** Whether a field shows as wrong. The script waits until something was changed in it. */
function useBad({ item, state }: FieldProps) {
  const { stock } = useLook();
  const name = item.n ?? "";
  const touched = state.get(name) !== (state.first[name] ?? "");
  return (state.badOf(item) && (stock || touched)) || undefined;
}

const nameOf = ({ l, n }: Item) => l ?? n ?? "Value";

/** Proxmox writes the values of a DNS plugin as "name=". */
const colonOf = (label: string) => (label.startsWith("CF_") ? "=" : ":");

/** A field's label. Proxmox ends one with a colon when it stands before its field. */
function Label({ item, id, off }: { item: Item; id?: string; off: boolean }) {
  const { stock } = useLook();
  if (!item.l || !item.lb) {
    return null;
  }
  const before = item.lb[0] < item.b[0];
  // the fields under a radio button of the OS step
  const right = before && item.lb[0] === 21;
  return (
    <label
      htmlFor={id}
      className={`fx-label ${off ? "off" : ""} ${stock && right ? "right" : ""} ${item.lb[3] > 24 ? "tall" : ""}`}
      style={at(item.lb)}
    >
      {item.l}
      {stock && before && colonOf(item.l)}
    </label>
  );
}

function Spin({ item, state }: FieldProps) {
  const name = item.n ?? "";
  const by = (step: number) => () => {
    const now = Number(state.text(name) || item.h || 0) || 0;
    state.set(name, String(Math.max(0, now + step)));
  };
  return (
    <span className="spin">
      <button
        type="button"
        tabIndex={-1}
        aria-label={`More ${nameOf(item)}`}
        disabled={state.offOf(item)}
        onClick={by(1)}
      />
      <button
        type="button"
        tabIndex={-1}
        aria-label={`Less ${nameOf(item)}`}
        disabled={state.offOf(item)}
        onClick={by(-1)}
      />
    </span>
  );
}

export function TextField({ item, state }: FieldProps) {
  const id = useId();
  const name = item.n ?? "";
  const off = state.offOf(item);
  const bad = useBad({ item, state });
  const shared = {
    "aria-invalid": bad,
    "aria-label": item.lb ? undefined : nameOf(item),
    disabled: off,
    id,
    onChange: (event: { target: { value: string } }) =>
      state.set(name, event.target.value),
    placeholder: item.h,
    spellCheck: false,
    value: state.text(name),
  };
  const lines = item.k === "area";
  return (
    <>
      <Label item={item} id={id} off={off} />
      <span
        className={`fx-field ${item.k} ${off ? "off" : ""}`}
        style={at(item.b)}
      >
        {lines ? (
          <textarea {...shared} />
        ) : (
          <input
            {...shared}
            type={item.k === "password" ? "password" : "text"}
            inputMode={item.k === "number" ? "decimal" : undefined}
            autoComplete={item.k === "password" ? "new-password" : "off"}
            data-1p-ignore
          />
        )}
        {item.k === "number" && <Spin item={item} state={state} />}
      </span>
    </>
  );
}

const VERSIONS: Record<string, string[]> = {
  Linux: ["7.x - 2.6 Kernel", "2.4 Kernel"],
  "Microsoft Windows": ["11/2022/2025", "10/2016/2019", "8.x/2012/2012r2"],
  Other: ["-"],
  "Solaris Kernel": ["Solaris Kernel"],
};

/** Fields that take more than one value. */
const MANY = /^(content|mountoptions|nodes|groups)$/;

const optionsOf = (item: Item, state: FormState) => {
  if (item.n === "ostype") {
    return VERSIONS[state.text("osbase")] ?? item.o ?? [];
  }
  const value = state.text(item.n ?? "");
  return item.o ?? (value ? [value] : []);
};

/** Whether the field gets the cross that empties it. */
const canClear = (item: Item, value: string) =>
  value !== "" &&
  !item.req &&
  value !== item.h &&
  (item.h !== undefined ||
    item.v === undefined ||
    /^(proto|groups)$/.test(item.n ?? ""));

export function PickField({ item, state }: FieldProps) {
  const { Glyph } = useLook();
  const bad = useBad({ item, state });
  const [open, setOpen] = useState(false);
  const field = useRef<HTMLSpanElement>(null);
  const id = useId();
  const name = item.n ?? "";
  const value = state.text(name);
  const off = state.offOf(item);
  const many = MANY.test(name);
  const chosen = many ? value.split(", ").filter(Boolean) : [value];
  const pick = (option: string) => {
    if (many) {
      const next = chosen.includes(option)
        ? chosen.filter((other) => other !== option)
        : [...chosen, option];
      state.set(name, next.join(", "));
      return;
    }
    setOpen(false);
    state.set(name, option);
    if (name === "osbase") {
      state.set("ostype", VERSIONS[option]?.[0] ?? "");
    }
    field.current?.querySelector("button")?.focus({ preventScroll: true });
  };
  return (
    <>
      <Label item={item} id={id} off={off} />
      <span
        ref={field}
        className={`fx-field pick ${off ? "off" : ""} ${open ? "open" : ""}`}
        style={at(item.b)}
      >
        <button
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-label={`${nameOf(item)}: ${value || (item.h ?? "empty")}`}
          aria-invalid={bad}
          disabled={off}
          onClick={() => setOpen(!open)}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setOpen(true);
            }
          }}
          className={value ? "" : "empty"}
        >
          <span>{value || item.h}</span>
        </button>
        {!off && canClear(item, value) && (
          <button
            type="button"
            tabIndex={-1}
            aria-label={`Clear ${nameOf(item)}`}
            onClick={() => state.set(name, "")}
            className="clear"
          >
            <Glyph name="times" />
          </button>
        )}
        <i className={`arrow ${name === "expire" ? "date" : ""}`} />
      </span>
      {open && (
        <Popup
          field={field}
          label={nameOf(item)}
          options={optionsOf(item, state)}
          chosen={chosen}
          onPick={pick}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

/** A checkbox or a radio button. */
export function Tick({ item, state }: FieldProps) {
  const id = useId();
  const group = useId();
  const { Glyph } = useLook();
  const name = item.n ?? "";
  const radio = item.k === "radio";
  const on = radio ? state.get(name) === item.t : state.get(name) === true;
  const off = state.offOf(item);
  return (
    <>
      <span
        className={`fx-tick ${radio ? "radio" : ""} ${(item.lb?.[0] ?? 0) > item.b[0] ? "side" : ""} ${off ? "off" : ""}`}
        style={at(item.b)}
      >
        <input
          id={id}
          type={radio ? "radio" : "checkbox"}
          name={radio ? `${group}${name}` : undefined}
          aria-label={item.lb ? undefined : nameOf(item)}
          checked={on}
          disabled={off}
          onChange={() => state.set(name, radio ? (item.t ?? "") : !on)}
        />
        {!radio && <Glyph name="check" />}
      </span>
      <Label item={item} id={id} off={off} />
    </>
  );
}

/** Text that can't be changed. */
export function Shown({ item, state }: FieldProps) {
  const { stock } = useLook();
  const name = item.n ?? "";
  const value =
    name === "totalcores"
      ? String(Number(state.text("sockets")) * Number(state.text("cores")) || 1)
      : state.text(name);
  let shown: ReactNode = value;
  if (!value && !stock) {
    shown = "–";
  }
  return (
    <>
      <Label item={item} off={false} />
      <span className="fx-show" style={at(item.b)}>
        {shown}
      </span>
    </>
  );
}
