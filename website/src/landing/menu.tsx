"use client";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, ReactNode, RefObject } from "react";

import { Icon } from "./icon";
import type { IconName } from "./icon";

/** Calls `close` when a pointer goes down outside `ref` while `active`. */
export function useOutside(
  ref: RefObject<HTMLElement | null>,
  active: boolean,
  close: () => void
) {
  const latest = useRef(close);
  latest.current = close;
  useEffect(() => {
    if (!active) {
      return;
    }
    const onDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) {
        latest.current();
      }
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [ref, active]);
}

const KEYS = "lp-keys";
const byKeyboard = () => document.documentElement.classList.contains(KEYS);

/** Shows focus rings only while the keyboard is in use, as the userscript's pt-keys class does (src/scripts/main.ts). */
export function useKeys() {
  useEffect(() => {
    const { classList } = document.documentElement;
    const onKey = (event: globalThis.KeyboardEvent) => {
      const plain = !(event.metaKey || event.ctrlKey || event.altKey);
      if (plain && /^(Tab|Arrow)/.test(event.key)) {
        classList.add(KEYS);
      }
    };
    const onPointer = () => classList.remove(KEYS);
    addEventListener("keydown", onKey, true);
    addEventListener("pointerdown", onPointer, true);
    return () => {
      removeEventListener("keydown", onKey, true);
      removeEventListener("pointerdown", onPointer, true);
    };
  }, []);
}

export interface Item {
  key: string;
  label: string;
  icon?: IconName;
  off?: boolean;
  danger?: boolean;
}

/** A menu's row, or a line between two of them. */
export type MenuEntry = Item | "-";

/** A dropdown menu, 8px under its button, or the list of a select. From the keyboard it focuses the first row; arrow keys, Home and End move, Escape closes. */
export function Menu({
  label,
  items,
  current,
  select = false,
  style,
  onPick,
  onClose,
}: {
  label: string;
  items: MenuEntry[];
  current?: string;
  select?: boolean;
  style?: CSSProperties;
  onPick: (key: string) => void;
  onClose: (refocus: boolean) => void;
}) {
  const list = useRef<HTMLDivElement>(null);
  const all = () => [
    ...(list.current?.querySelectorAll<HTMLElement>("button:enabled") ?? []),
  ];

  useEffect(() => {
    if (!byKeyboard()) {
      list.current?.focus({ preventScroll: true });
      return;
    }
    const buttons = all();
    (buttons.find((item) => item.dataset.on === "true") ?? buttons[0])?.focus();
  }, []);

  const onKeyDown = (event: KeyboardEvent) => {
    const buttons = all();
    const at = buttons.indexOf(document.activeElement as HTMLElement);
    const moves: Record<string, number> = {
      ArrowDown: (at + 1) % buttons.length,
      ArrowUp:
        at === -1
          ? buttons.length - 1
          : (at - 1 + buttons.length) % buttons.length,
      End: buttons.length - 1,
      Home: 0,
    };
    const move = moves[event.key];
    if (move !== undefined) {
      event.preventDefault();
      buttons[move]?.focus();
    } else if (event.key === "Escape") {
      event.preventDefault();
      onClose(true);
    } else if (event.key === "Tab") {
      onClose(false);
    }
  };

  return (
    <div
      ref={list}
      role={select ? "listbox" : "menu"}
      aria-label={label}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      style={{ top: "calc(100% + 8px)", ...style }}
      className="lp-menu"
    >
      {items.map((item, i) => {
        if (item === "-") {
          return <hr key={i} className="lp-sep" />;
        }
        const on = item.key === current;
        return (
          <button
            key={item.key}
            type="button"
            role={select ? "option" : "menuitem"}
            aria-selected={select ? on : undefined}
            tabIndex={-1}
            data-on={on}
            disabled={item.off}
            className={`lp-item ${item.danger ? "danger" : ""}`}
            onClick={() => onPick(item.key)}
          >
            {item.icon && <Icon name={item.icon} />}
            {item.label}
            {on && <Icon name="check" className="end" />}
          </button>
        );
      })}
    </div>
  );
}

/** A button that opens a menu below or above it, lined up with its right edge or its left one. */
export function MenuButton({
  label,
  items,
  onPick,
  className,
  children,
  align = "right",
  side = "bottom",
  iconOnly = false,
  value,
}: {
  align?: "left" | "right";
  side?: "top" | "bottom";
  iconOnly?: boolean;
  /** The chosen item. Makes the menu a select. */
  value?: string;
  label: string;
  items: (string | MenuEntry)[];
  onPick: (item: string) => void;
  className: string;
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const select = value !== undefined;
  const name = select ? `${label}: ${value}` : label;
  useOutside(root, open, () => setOpen(false));
  return (
    <div ref={root} className="relative flex">
      <button
        ref={button}
        type="button"
        aria-label={iconOnly || select ? name : undefined}
        aria-haspopup={select ? "listbox" : "menu"}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setOpen(true);
          }
        }}
        className={className}
      >
        {children}
      </button>
      {open && (
        <Menu
          label={label}
          current={value}
          select={select}
          items={items.map((item) =>
            typeof item === "string" && item !== "-"
              ? { key: item, label: item }
              : item
          )}
          style={{
            ...(select && { minWidth: "100%", top: "calc(100% + 4px)" }),
            ...(side === "top" && { bottom: "calc(100% + 8px)", top: "auto" }),
            ...(align === "right" ? { right: 0 } : { left: 0 }),
          }}
          onClose={(refocus) => {
            setOpen(false);
            if (refocus) {
              button.current?.focus();
            }
          }}
          onPick={(item) => {
            setOpen(false);
            button.current?.focus({ preventScroll: true });
            onPick(item);
          }}
        />
      )}
    </div>
  );
}

/** Kumo's Select: a field with both carets, and a list under it that checks the chosen option. */
export function Select({
  label,
  options,
  value,
  onChange,
  className = "",
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (option: string) => void;
  className?: string;
}) {
  return (
    <MenuButton
      label={label}
      items={options}
      value={value}
      align="left"
      onPick={onChange}
      className={`lp-select ${className}`}
    >
      {value}
    </MenuButton>
  );
}
