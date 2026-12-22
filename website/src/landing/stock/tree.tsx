"use client";
import { useState } from "react";

import { TREE_ORDER } from "../data";
import type { Kind, Resource } from "../data";
import { useDemo } from "../state";
import { Tags, TypeIcon } from "./grid";

export const KIND_ICONS: Record<Kind, string> = {
  lxc: "cube",
  node: "building",
  pool: "tags",
  qemu: "desktop",
  root: "server",
  sdn: "th",
  storage: "database",
};

export const fullName = ({ kind, name, vmid }: Resource) => {
  if (vmid) {
    return `${vmid} (${name})`;
  }
  return kind === "storage" || kind === "sdn" ? `${name} (pt-test)` : name;
};

export const iconOf = ({ id, kind, running }: Resource) => {
  const guest = kind === "lxc" || kind === "qemu";
  const color = guest && !running ? "dim" : "mid";
  return {
    c: guest && running ? undefined : color,
    i: KIND_ICONS[kind],
    t: id,
  } as const;
};

function Node({
  item,
  depth,
  open,
  onFold,
}: {
  item: Resource;
  depth: number;
  open?: boolean;
  onFold?: () => void;
}) {
  const { item: current, select } = useDemo();
  const name = fullName(item);
  const used = item.kind === "storage" ? item.usage : undefined;
  return (
    <div
      className="st-node"
      data-on={item.id === current.id}
      style={{ paddingLeft: depth * 16 + 1 }}
    >
      {onFold ? (
        <button
          type="button"
          aria-label={`${open ? "Collapse" : "Expand"} ${name}`}
          aria-expanded={open}
          onClick={onFold}
          className={`fold ${open ? "open" : ""}`}
        />
      ) : (
        <span className="fold" />
      )}
      <button
        type="button"
        aria-current={item.id === current.id || undefined}
        onClick={() => select(item.id)}
        onDoubleClick={onFold}
        className="name"
      >
        <TypeIcon cell={iconOf(item)} />
        {used && (
          <span className="usage">
            <i style={{ height: used }} />
          </span>
        )}
        <span>{name}</span>
        {item.tags && <Tags tags={item.tags} dots />}
      </button>
    </div>
  );
}

/** The server view: every resource, under the node it is on. */
export function Tree() {
  const { resources } = useDemo();
  const [shut, setShut] = useState<string[]>([]);
  const fold = (id: string) => () =>
    setShut(
      shut.includes(id) ? shut.filter((other) => other !== id) : [...shut, id]
    );
  const find = (id: string) => resources.find((item) => item.id === id);
  const node = find("pt-test");
  const pool = find("prod");
  const rootOpen = !shut.includes("root");
  const nodeOpen = !shut.includes("pt-test");
  return (
    <nav aria-label="Resources" className="st-tree">
      <Node
        item={{ id: "root", kind: "root", name: "Datacenter" }}
        depth={0}
        open={rootOpen}
        onFold={fold("root")}
      />
      {rootOpen && node && (
        <Node item={node} depth={1} open={nodeOpen} onFold={fold("pt-test")} />
      )}
      {rootOpen &&
        nodeOpen &&
        TREE_ORDER.map((id) => {
          const item = find(id);
          return item && <Node key={id} item={item} depth={2} />;
        })}
      {rootOpen && pool && <Node item={pool} depth={1} />}
    </nav>
  );
}
