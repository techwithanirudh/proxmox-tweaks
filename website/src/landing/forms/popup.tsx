"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, RefObject } from "react";
import { createPortal } from "react-dom";

/** Room for the list under the field, or over it when there is more there. */
function placeOf(field: HTMLElement, root: HTMLElement): CSSProperties {
  const outer = root.getBoundingClientRect();
  const box = field.getBoundingClientRect();
  const zoom = outer.width / root.offsetWidth || 1;
  const under = (outer.bottom - box.bottom) / zoom - 12;
  const over = (box.top - outer.top) / zoom - 12;
  const up = under < 180 && over > under;
  return {
    left: (box.left - outer.left) / zoom,
    maxHeight: Math.min(302, up ? over : under),
    minWidth: box.width / zoom,
    ...(up
      ? { bottom: (outer.bottom - box.top) / zoom + 1 }
      : { top: (box.bottom - outer.top) / zoom + 1 }),
  };
}

/** The list of a field. It sits over the window, so the window's own scrolling can't cut it off. */
export function Popup({
  field,
  label,
  options,
  chosen,
  onPick,
  onClose,
}: {
  field: RefObject<HTMLElement | null>;
  label: string;
  options: string[];
  chosen: string[];
  onPick: (option: string) => void;
  onClose: () => void;
}) {
  const list = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<CSSProperties | null>(null);
  const root = field.current?.closest<HTMLElement>(".fx-mask");
  const latest = useRef(onClose);
  latest.current = onClose;

  useLayoutEffect(() => {
    if (field.current && root) {
      setPlace(placeOf(field.current, root));
    }
  }, [field, root]);

  useEffect(() => {
    if (!place) {
      return;
    }
    const all = list.current;
    const on = all?.querySelector<HTMLElement>('[aria-selected="true"]');
    (on ?? all?.querySelector("button"))?.focus({ preventScroll: true });
    if (all && on) {
      all.scrollTop = on.offsetTop - 60;
    }
    const outside = (event: Event) => {
      const target = event.target as Node;
      if (!(all?.contains(target) || field.current?.contains(target))) {
        latest.current();
      }
    };
    document.addEventListener("pointerdown", outside);
    root?.addEventListener("scroll", outside, true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      root?.removeEventListener("scroll", outside, true);
    };
  }, [place, field, root]);

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      event.preventDefault();
      const all = [...(list.current?.querySelectorAll("button") ?? [])];
      const at = all.indexOf(document.activeElement as HTMLButtonElement);
      all[Math.min(all.length - 1, Math.max(0, at + step))]?.focus();
    } else if (event.key === "Escape" || event.key === "Tab") {
      event.preventDefault();
      event.stopPropagation();
      onClose();
      field.current?.querySelector("button")?.focus({ preventScroll: true });
    }
  };

  return (
    root &&
    place &&
    createPortal(
      <div
        ref={list}
        role="listbox"
        aria-label={label}
        onKeyDown={onKeyDown}
        className="fx-list"
        style={place}
      >
        {options.map((option) => (
          <button
            key={option}
            type="button"
            role="option"
            tabIndex={-1}
            aria-selected={chosen.includes(option)}
            onClick={() => onPick(option)}
          >
            {option}
          </button>
        ))}
      </div>,
      root
    )
  );
}
