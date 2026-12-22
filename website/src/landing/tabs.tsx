"use client";
import { useRef, useState } from "react";
import type { KeyboardEvent } from "react";

import { Icon } from "./icon";
import { Menu, useOutside } from "./menu";
import { pagesOf } from "./nav";
import type { Tab } from "./nav";
import { usePlate } from "./segmented";

/** What a menu needs to its right, so one near the edge of a phone stays on it. */
const MENU_ROOM = 190;

/** Arrow keys, Home and End move along the tabs, and open a plain tab as they reach it (src/scripts/shell/slider.ts). */
function moveAlong(
  event: KeyboardEvent<HTMLDivElement>,
  tabs: Tab[],
  onSelect: (id: string) => void
) {
  const buttons = [
    ...event.currentTarget.querySelectorAll<HTMLElement>("[role=tab]"),
  ];
  const at = buttons.indexOf(event.target as HTMLElement);
  const moves: Record<string, number> = {
    ArrowLeft: (at - 1 + buttons.length) % buttons.length,
    ArrowRight: (at + 1) % buttons.length,
    End: buttons.length - 1,
    Home: 0,
  };
  const move = moves[event.key];
  const next = move === undefined ? undefined : buttons[move];
  if (at === -1 || !next) {
    return;
  }
  event.preventDefault();
  next.focus();
  const tab = tabs.find((item) => item.name === next.dataset.tab);
  if (tab?.id) {
    onSelect(tab.id);
  }
}

function TabButton({
  tab,
  active,
  open,
  onToggle,
}: {
  tab: Tab;
  active: boolean;
  open: boolean;
  onToggle: (button: HTMLElement) => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      data-tab={tab.name}
      aria-selected={active}
      tabIndex={active ? 0 : -1}
      aria-haspopup={tab.pages ? "menu" : undefined}
      aria-expanded={tab.pages ? open : undefined}
      onClick={(event) => onToggle(event.currentTarget)}
      onKeyDown={(event) => {
        if (tab.pages && event.key === "ArrowDown") {
          event.preventDefault();
          onToggle(event.currentTarget);
        }
      }}
      className="lp-tab"
    >
      {tab.name}
      {tab.pages && <Icon name="caretDown" size={12} className="dim" />}
    </button>
  );
}

/** The tab row: plain tabs open a page, the others open a menu of pages. */
export function TabBar({
  tabs,
  page,
  onSelect,
}: {
  tabs: Tab[];
  page: string;
  onSelect: (id: string) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<{ name: string; left: number } | null>(null);
  const chosen =
    tabs.find((tab) => pagesOf(tab).some(([id]) => id === page))?.name ?? "";
  usePlate(track, chosen);
  const close = (refocus = false) => {
    if (refocus && open) {
      track.current
        ?.querySelector<HTMLElement>(`[data-tab="${open.name}"]`)
        ?.focus();
    }
    setOpen(null);
  };
  useOutside(root, open !== null, () => setOpen(null));

  const toggle = (tab: Tab, button: HTMLElement) => {
    if (tab.id) {
      setOpen(null);
      onSelect(tab.id);
      return;
    }
    const bar = track.current;
    const start = root.current?.getBoundingClientRect().left ?? 0;
    const left = Math.min(
      button.offsetLeft +
        (bar?.offsetLeft ?? 0) -
        (bar?.parentElement?.scrollLeft ?? 0),
      window.innerWidth - start - MENU_ROOM
    );
    setOpen(open?.name === tab.name ? null : { left, name: tab.name });
  };

  return (
    <div ref={root} className="relative flex min-w-0">
      <div className="min-w-0 [scrollbar-width:none] overflow-x-auto p-px">
        <div
          ref={track}
          role="tablist"
          aria-label="Pages"
          onKeyDown={(event) => moveAlong(event, tabs, onSelect)}
          className="lp-tabs"
        >
          <span className="lp-plate" aria-hidden="true" />
          {tabs.map((tab) => (
            <TabButton
              key={tab.name}
              tab={tab}
              active={chosen === tab.name}
              open={open?.name === tab.name}
              onToggle={(button) => toggle(tab, button)}
            />
          ))}
        </div>
      </div>
      {open && (
        <Menu
          label={open.name}
          items={(tabs.find((tab) => tab.name === open.name)?.pages ?? []).map(
            ([key, label]) => ({ key, label })
          )}
          current={page}
          style={{ left: open.left, minWidth: 144 }}
          onClose={close}
          onPick={(id) => {
            setOpen(null);
            onSelect(id);
          }}
        />
      )}
    </div>
  );
}
