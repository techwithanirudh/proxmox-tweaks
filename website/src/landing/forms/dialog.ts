"use client";
import { useEffect, useId, useRef } from "react";
import type { KeyboardEvent } from "react";

const FIELDS =
  "input:enabled, textarea:enabled, button:enabled:not([tabindex='-1'])";

/** What a window needs: focus on its first field, Tab that stays inside, and Escape to close. */
export function useDialog(onClose: () => void) {
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    const el = panel.current;
    // the other look has the same window open, out of sight
    if (!el || el.closest("[inert]")) {
      return;
    }
    const before = document.activeElement as HTMLElement | null;
    const touch = matchMedia("(pointer: coarse)").matches;
    // a keyboard would open over the window on a phone
    const field = touch
      ? null
      : el.querySelector<HTMLElement>(".fx-form :is(input, button):enabled");
    (field ?? el).focus({ preventScroll: true });
    return () => before?.focus({ preventScroll: true });
  }, []);
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
      return;
    }
    const all = [
      ...(panel.current?.querySelectorAll<HTMLElement>(FIELDS) ?? []),
    ];
    const end = event.shiftKey ? all[0] : all.at(-1);
    if (event.key === "Tab" && document.activeElement === end) {
      event.preventDefault();
      (event.shiftKey ? all.at(-1) : all[0])?.focus();
    }
  };
  return {
    id,
    panel: {
      "aria-labelledby": id,
      "aria-modal": true,
      onKeyDown,
      ref: panel,
      role: "dialog",
      tabIndex: -1,
    } as const,
  };
}
