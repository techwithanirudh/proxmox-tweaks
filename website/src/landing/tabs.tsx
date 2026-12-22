"use client";
import { useRef, useState } from "react";
import type { KeyboardEvent } from "react";

import { Icon } from "./icon";
import { Menu, useOutside } from "./menu";
import { usePlate } from "./segmented";

export interface Tab {
  name: string;
  pages?: string[];
}

/** A node's tabs, as the script groups them: the second sidebar's pages behind five menus. */
export const NODE_TABS: Tab[] = [
  { name: "Summary" },
  { name: "Shell" },
  {
    name: "System",
    pages: [
      "Services",
      "Network",
      "Certificates",
      "DNS",
      "Hosts",
      "Options",
      "Time",
      "System log",
    ],
  },
  { name: "Updates", pages: ["Available updates", "Repositories"] },
  { name: "Firewall", pages: ["Rules", "Options", "Log"] },
  { name: "Disks", pages: ["Overview", "LVM", "LVM-Thin", "Directory", "ZFS"] },
  {
    name: "More",
    pages: ["Search", "Notes", "Replication", "Task history", "Subscription"],
  },
];

/** A page's id: the tab name, or "Tab/Page" for a page behind a menu. */
export const pageId = (tab: string, page?: string) =>
  page ? `${tab}/${page}` : tab;

export const pageTitle = (id: string) => id.split("/").at(-1) ?? id;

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
  if (tab && !tab.pages) {
    onSelect(tab.name);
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
  const chosen = page.split("/")[0] ?? page;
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
    if (!tab.pages) {
      setOpen(null);
      onSelect(tab.name);
      return;
    }
    const bar = track.current;
    const left =
      button.offsetLeft +
      (bar?.offsetLeft ?? 0) -
      (bar?.parentElement?.scrollLeft ?? 0);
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
            (name) => ({ key: pageId(open.name, name), label: name })
          )}
          current={page}
          style={{ left: open.left }}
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
