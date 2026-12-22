"use client";
import { useLayoutEffect, useRef } from "react";
import type { KeyboardEvent, RefObject } from "react";

/** Moves a track's plate under its chosen tab, as the userscript's anchored plate does (ui/_tabs.scss). */
export function usePlate(track: RefObject<HTMLElement | null>, chosen: string) {
  useLayoutEffect(() => {
    const el = track.current;
    if (!el) {
      return;
    }
    const place = () => {
      const on = el.querySelector<HTMLElement>(
        ':scope > [aria-selected="true"], :scope > [aria-checked="true"]'
      );
      if (!on) {
        delete el.dataset.plate;
        return;
      }
      el.style.setProperty("--plate-left", `${on.offsetLeft}px`);
      el.style.setProperty("--plate-width", `${on.offsetWidth}px`);
      el.dataset.plate = "";
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(el);
    return () => observer.disconnect();
  }, [track, chosen]);
}

/** A segmented control: a recessed track with the chosen option on a raised plate. Arrow keys move between options. */
export function Segmented({
  label,
  options,
  value,
  onChange,
  size = "sm",
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
  size?: "sm" | "md";
}) {
  const track = useRef<HTMLDivElement>(null);
  usePlate(track, value);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const steps: Record<string, number> = {
      ArrowDown: 1,
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -1,
    };
    const step = steps[event.key];
    if (!step) {
      return;
    }
    event.preventDefault();
    const at = options.indexOf(value);
    const next = options[(at + step + options.length) % options.length];
    if (next) {
      onChange(next);
      event.currentTarget
        .querySelector<HTMLElement>(`[data-value="${next}"]`)
        ?.focus();
    }
  };
  return (
    <div
      ref={track}
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={`lp-tabs ${size === "sm" ? "sm" : ""}`}
    >
      <span className="lp-plate" aria-hidden="true" />
      {options.map((option) => {
        const on = option === value;
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={on}
            data-value={option}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(option)}
            className="lp-tab"
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}
