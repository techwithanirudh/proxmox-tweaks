"use client";
import { useEffect, useRef, useState } from "react";

import { useDemo } from "../state";
import { sideMenuOf } from "./data";
import type { SideItem } from "./data";
import { Fa } from "./icon";

function Entry({
  entry: [id, label, icon, , children],
  level,
  open,
  onFold,
}: {
  entry: SideItem;
  level: number;
  open: boolean;
  onFold: () => void;
}) {
  const { page, open: go } = useDemo();
  return (
    <div className="st-side-item" data-on={id === page}>
      <button
        type="button"
        aria-current={id === page ? "page" : undefined}
        onClick={() => go(id)}
        style={{ paddingLeft: level * 16 + 6 }}
      >
        <Fa name={icon} />
        {label}
      </button>
      {children && (
        <button
          type="button"
          aria-label={`${open ? "Collapse" : "Expand"} ${label}`}
          aria-expanded={open}
          onClick={onFold}
          className={`fold ${open ? "open" : ""}`}
        />
      )}
    </div>
  );
}

/** The pages of what is chosen in the tree. When they don't fit, arrows at both ends scroll them. */
export function Side() {
  const { item, page } = useDemo();
  const { items, width } = sideMenuOf(item);
  const [folds, setFolds] = useState<Record<string, boolean>>({});
  const [over, setOver] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const isOpen = ([id, , , open, children]: SideItem) =>
    folds[id] ??
    (open === 1 || children?.some(([child]) => child === page)) ??
    false;

  useEffect(() => {
    const el = list.current;
    const frame = el?.parentElement;
    if (!el || !frame) {
      return;
    }
    const measure = () => setOver(el.scrollHeight > frame.clientHeight + 1);
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    measure();
    return () => observer.disconnect();
  }, [items, folds]);

  useEffect(() => {
    const el = list.current;
    const on = el?.querySelector<HTMLElement>("[data-on=true]");
    if (!el || !on) {
      return;
    }
    const top = on.offsetTop - el.offsetTop;
    if (top < el.scrollTop || top + 29 > el.scrollTop + el.clientHeight) {
      el.scrollTop = top - 58;
    }
  }, [page, over]);

  const scroll = (by: number) => () =>
    list.current?.scrollBy({ behavior: "smooth", top: by });
  return (
    <nav aria-label="Pages" className="st-side" style={{ width }}>
      {over && (
        <button
          type="button"
          aria-label="Scroll up"
          onClick={scroll(-116)}
          className="more up"
        />
      )}
      <div ref={list} className="list">
        {items.map((entry) => {
          const open = isOpen(entry);
          const [id, , , , children] = entry;
          return (
            <div key={id}>
              <Entry
                entry={entry}
                level={0}
                open={open}
                onFold={() => setFolds({ ...folds, [id]: !open })}
              />
              {open &&
                children?.map((child) => (
                  <Entry
                    key={child[0]}
                    entry={child}
                    level={1}
                    open={false}
                    onFold={() => {}}
                  />
                ))}
            </div>
          );
        })}
      </div>
      {over && (
        <button
          type="button"
          aria-label="Scroll down"
          onClick={scroll(116)}
          className="more"
        />
      )}
    </nav>
  );
}
