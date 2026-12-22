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

function Results({
  base,
  inline,
  query,
  found,
  at,
  onHover,
  onPick,
}: {
  base: string;
  inline: boolean;
  query: string;
  found: Resource[];
  at: number;
  onHover: (index: number) => void;
  onPick: (item: Resource) => void;
}) {
  return (
    <ul
      id={`${base}-list`}
      role="listbox"
      aria-label="Results"
      className={
        inline
          ? "lp-fade mt-2 flex min-h-0 flex-1 [scrollbar-width:none] flex-col overflow-auto overscroll-contain px-4 pb-4 sm:px-5 sm:pb-5"
          : "lp-menu lp-fade top-[calc(100%+2px)] left-0 flex max-h-[360px] w-[min(400px,80vw)] flex-col overflow-auto"
      }
    >
      {found.map((item, i) => (
        <Row
          key={item.id}
          id={`${base}-${item.id}`}
          item={item}
          on={i === at}
          onHover={() => onHover(i)}
          onPick={() => onPick(item)}
        />
      ))}
      {found.length === 0 && (
        <li className="px-2 py-1.5 text-sm text-(--subtle)">
          Nothing matches “{query}”.
        </li>
      )}
    </ul>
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
      const next = (at + step + found.length) % found.length;
      setAt(next);
      document
        .querySelector(`#${CSS.escape(`${base}-${found[next]?.id}`)}`)
        ?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter") {
      pick(found[at]);
    } else if (event.key === "Escape" && !inline) {
      setOpen(false);
    }
  };

  return (
    <div ref={root} className={inline ? "flex h-full flex-col" : "relative"}>
      <label
        className={`lp-field h-9 flex-none ${inline ? "mx-4 mt-4 sm:mx-5 sm:mt-5" : ""}`}
      >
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
        <Results
          base={base}
          inline={inline}
          query={query}
          found={found}
          at={at}
          onHover={setAt}
          onPick={pick}
        />
      )}
    </div>
  );
}
