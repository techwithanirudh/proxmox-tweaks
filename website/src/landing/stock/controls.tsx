"use client";
import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

import { useOutside } from "../menu";
import type { MenuLine } from "./data";
import { Fa } from "./icon";

/** A menu as Proxmox draws it: icons left of a line. Arrow keys move, Escape closes. */
export function Drop({
  label,
  lines,
  onPick,
  onClose,
}: {
  label: string;
  lines: MenuLine[];
  onPick: (name: string, id?: string) => void;
  onClose: () => void;
}) {
  const list = useRef<HTMLDivElement>(null);
  const buttons = () => [
    ...(list.current?.querySelectorAll<HTMLElement>("button:enabled") ?? []),
  ];
  useEffect(() => {
    list.current?.focus({ preventScroll: true });
  }, []);
  const onKeyDown = (event: KeyboardEvent) => {
    const all = buttons();
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      event.preventDefault();
      const at = all.indexOf(document.activeElement as HTMLElement);
      all[
        (Math.max(at, step < 0 ? 0 : -1) + step + all.length) % all.length
      ]?.focus();
    } else if (event.key === "Escape" || event.key === "Tab") {
      onClose();
    }
  };
  return (
    <div
      ref={list}
      role="menu"
      aria-label={label}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      className="st-menu"
    >
      {lines.map((line, i) =>
        line === "-" || !line[0] ? (
          <hr key={i} />
        ) : (
          <button
            key={line[0]}
            type="button"
            role="menuitem"
            tabIndex={-1}
            disabled={line[2] === 1}
            onClick={() => onPick(line[0], line[3])}
          >
            <span className="icon">{line[1] && <Fa name={line[1]} />}</span>
            {line[0]}
          </button>
        )
      )}
    </div>
  );
}

interface ButtonProps {
  label: string;
  icon?: string;
  off?: boolean;
  look?: string;
  pressed?: boolean;
  /** Its least width. */
  width?: number;
  /** Opens this menu; with `onPress` too, only from the arrow at its end. */
  menu?: MenuLine[];
  onPress?: () => void;
  onPick?: (name: string, id?: string) => void;
}

function Face({ label, icon }: Pick<ButtonProps, "label" | "icon">) {
  return (
    <>
      {icon && <Fa name={icon} />}
      {label && <span className="text">{label}</span>}
    </>
  );
}

/** A Proxmox button: plain, with a menu, or split in two. */
export function Btn({
  label,
  icon,
  off = false,
  look = "",
  pressed,
  width,
  menu,
  onPress,
  onPick,
}: ButtonProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLSpanElement>(null);
  useOutside(root, open, () => setOpen(false));
  if (!menu) {
    return (
      <button
        type="button"
        disabled={off}
        aria-pressed={pressed}
        onClick={onPress}
        className={`st-btn ${look}`}
        style={{ minWidth: width }}
      >
        <Face label={label} icon={icon} />
      </button>
    );
  }
  const toggle = () => setOpen(!open);
  return (
    <span ref={root} className="relative inline-flex">
      <span
        className={`st-btn ${look} ${off ? "off" : ""} ${open ? "open" : ""} ${onPress ? "split" : ""}`}
      >
        <button
          type="button"
          disabled={off}
          aria-haspopup={onPress ? undefined : "menu"}
          aria-expanded={onPress ? undefined : open}
          onClick={onPress ?? toggle}
        >
          <Face label={label} icon={icon} />
          {!onPress && <i className="arrow" />}
        </button>
        {onPress && (
          <button
            type="button"
            disabled={off}
            aria-label={`More ways to ${label.toLowerCase()}`}
            aria-haspopup="menu"
            aria-expanded={open}
            onClick={toggle}
          >
            <i className="arrow" />
          </button>
        )}
      </span>
      {open && (
        <Drop
          label={label}
          lines={menu}
          onClose={() => setOpen(false)}
          onPick={(name, id) => {
            setOpen(false);
            onPick?.(name, id);
          }}
        />
      )}
    </span>
  );
}

/** Buttons joined into one, of which one is pressed. */
export function Segments({
  options,
  value,
  onChange,
  look = "",
}: {
  options: string[];
  value: string;
  onChange: (value: string) => void;
  look?: string;
}) {
  return (
    <span className="st-seg">
      {options.map((option) => (
        <Btn
          key={option}
          label={option}
          look={look}
          pressed={option === value}
          onPress={() => onChange(option)}
        />
      ))}
    </span>
  );
}

/** A field with an arrow, that opens a list. */
export function Combo({
  label,
  value,
  options,
  width,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  width?: number | string;
  onChange?: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLSpanElement>(null);
  useOutside(root, open, () => setOpen(false));
  return (
    <span ref={root} className="relative inline-flex min-w-0" style={{ width }}>
      <button
        type="button"
        aria-label={`${label}: ${value}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="st-field combo"
      >
        <span className="truncate">{value}</span>
        <i className="arrow" />
      </button>
      {open && (
        <span role="listbox" aria-label={label} className="st-menu list">
          {options.map((option) => (
            <button
              key={option}
              type="button"
              role="option"
              aria-selected={option === value}
              onClick={() => {
                setOpen(false);
                onChange?.(option);
              }}
            >
              {option}
            </button>
          ))}
        </span>
      )}
    </span>
  );
}

export function Check({
  label,
  on,
  after = false,
  onChange,
}: {
  label: string;
  on: boolean;
  /** Puts the box after the label. */
  after?: boolean;
  onChange?: (on: boolean) => void;
}) {
  const [own, setOwn] = useState(on);
  const checked = onChange ? on : own;
  return (
    <label className={`st-check ${after ? "flex-row-reverse" : ""}`}>
      <input
        type="checkbox"
        checked={checked}
        onChange={() => (onChange ?? setOwn)(!checked)}
        className="sr-only"
      />
      <i />
      <span>{label}</span>
    </label>
  );
}
