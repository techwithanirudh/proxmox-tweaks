"use client";
import { useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

import { TAG_COLORS, TYPE_NAMES } from "./data";
import type { Kind, Resource } from "./data";
import { Icon } from "./icon";
import type { IconName } from "./icon";
import { useOutside } from "./menu";
import { useDemo } from "./state";

export const KIND_ICONS: Record<Kind, IconName> = {
  lxc: "cube",
  node: "hardDrives",
  pool: "tag",
  qemu: "desktop",
  root: "buildings",
  sdn: "tree",
  storage: "database",
};

export function Tags({
  tags,
  wide = false,
}: {
  tags?: string[];
  wide?: boolean;
}) {
  if (!tags?.length) {
    return null;
  }
  return (
    <span
      className={`flex flex-none ${wide ? "gap-2.5" : "gap-0.5"}`}
      title={tags.join(", ")}
    >
      {tags.map((tag) => (
        <span
          key={tag}
          className="size-3 rounded-full"
          style={{ background: TAG_COLORS[tag] }}
        />
      ))}
    </span>
  );
}

export function Dot({ running }: { running?: boolean }) {
  if (running === undefined) {
    return <i className="lp-dot none" />;
  }
  return (
    <i
      role="img"
      aria-label={running ? "Running" : "Stopped"}
      className={`lp-dot ${running ? "on" : ""}`}
    />
  );
}

const matches = (item: Resource, query: string) =>
  [item.name, item.vmid, TYPE_NAMES[item.kind], ...(item.tags ?? [])]
    .join(" ")
    .toLowerCase()
    .includes(query.trim().toLowerCase());

function Row({
  item,
  id,
  on,
  onPick,
  onHover,
}: {
  item: Resource;
  id: string;
  on: boolean;
  onPick: () => void;
  onHover: () => void;
}) {
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: the input above handles the keys, as a combobox should
    <li
      id={id}
      role="option"
      aria-selected={on}
      onPointerDown={(event) => event.preventDefault()}
      onClick={onPick}
      onPointerMove={onHover}
      className="lp-item"
    >
      <Icon name={KIND_ICONS[item.kind]} />
      <b className="truncate font-medium">{item.name}</b>
      {item.vmid && <span className="lp-sub">{item.vmid}</span>}
      <Tags tags={item.tags} wide />
      <span className="ml-auto flex items-center gap-2.5 text-[13px] text-(--subtle)">
        {TYPE_NAMES[item.kind]}
        <Dot running={item.running} />
      </span>
    </li>
  );
}

/** The sidebar's quick search: every guest, storage and network, with its type and a status dot. */
export function QuickSearch({
  inline = false,
  onPick,
}: {
  inline?: boolean;
  onPick?: (item: Resource) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const base = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(inline);
  const [at, setAt] = useState(0);
  const { resources } = useDemo();
  const found = resources.filter((item) => matches(item, query));
  const shown = inline || open;
  useOutside(root, open && !inline, () => setOpen(false));

  const pick = (item: Resource | undefined) => {
    if (!item) {
      return;
    }
    onPick?.(item);
    if (!inline) {
      setOpen(false);
      setQuery("");
    }
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const steps: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };
    const step = steps[event.key];
    if (step && found.length) {
      event.preventDefault();
      setOpen(true);
      setAt((at + step + found.length) % found.length);
    } else if (event.key === "Enter") {
      pick(found[at]);
    } else if (event.key === "Escape" && !inline) {
      setOpen(false);
    }
  };

  return (
    <div ref={root} className="relative">
      <label className="lp-field h-9">
        <Icon name="search" size={18} />
        <input
          type="text"
          role="combobox"
          aria-label="Quick search"
          aria-expanded={shown}
          aria-controls={`${base}-list`}
          aria-autocomplete="list"
          aria-activedescendant={
            shown && found[at] ? `${base}-${found[at].id}` : undefined
          }
          placeholder="Quick search..."
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setAt(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className="h-full!"
        />
      </label>
      {shown && (
        <ul
          id={`${base}-list`}
          role="listbox"
          aria-label="Results"
          className={
            inline
              ? "mt-2 flex flex-col"
              : "lp-menu lp-fade top-[calc(100%+2px)] left-0 flex max-h-[360px] w-[min(400px,80vw)] flex-col overflow-auto"
          }
        >
          {found.map((item, i) => (
            <Row
              key={item.id}
              id={`${base}-${item.id}`}
              item={item}
              on={i === at}
              onHover={() => setAt(i)}
              onPick={() => pick(item)}
            />
          ))}
          {found.length === 0 && (
            <li className="px-2 py-1.5 text-sm text-(--subtle)">
              Nothing matches “{query}”.
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
