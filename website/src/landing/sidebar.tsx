"use client";
import { useState } from "react";
import type { ReactNode } from "react";

import { asset } from "../components/asset";
import { TREE_ORDER } from "./data";
import type { Resource } from "./data";
import { Icon } from "./icon";
import type { IconName } from "./icon";
import { MenuButton } from "./menu";
import { Dot, KIND_ICONS, QuickSearch, Tags } from "./search";
import { useDemo } from "./state";
import { useToast } from "./toast";

/** Proxmox's own logo, sized and recolored for dark mode as the script does (sidebar/_sidebar.scss). */
export function Wordmark() {
  return (
    <img
      src={asset("proxmox-logo.svg")}
      alt="Proxmox"
      width={96}
      height={16}
      draggable={false}
      className="h-4 w-24 dark:[filter:invert(1)_hue-rotate(180deg)]"
    />
  );
}

/** One tree row, as the userscript draws it (sidebar/_sidebar.scss): an indent guide per level, then the node. */
function Row({
  depth,
  icon,
  name,
  current,
  off = false,
  onSelect,
  caret,
  children,
}: {
  depth: number;
  icon: IconName;
  name: string;
  current: boolean;
  off?: boolean;
  onSelect: () => void;
  caret?: { open: boolean; onToggle: () => void };
  children?: ReactNode;
}) {
  return (
    <li className="row">
      {Array.from({ length: depth }, (_, i) => (
        <span key={i} className="elbow" />
      ))}
      <div className={`text ${off ? "off" : ""}`}>
        <button
          type="button"
          aria-current={current}
          onClick={onSelect}
          className="pick"
        >
          <Icon name={icon} />
          <span className="name">{name}</span>
        </button>
        {caret && (
          <button
            type="button"
            aria-label={`${caret.open ? "Collapse" : "Expand"} ${name}`}
            aria-expanded={caret.open}
            onClick={caret.onToggle}
            className="caret"
          >
            <Icon name="caretRight" size={12} />
          </button>
        )}
        {children}
      </div>
    </li>
  );
}

function Leaf({
  item,
  depth,
  selected,
  onSelect,
}: {
  item: Resource;
  depth: number;
  selected: string;
  onSelect: (id: string) => void;
}) {
  const meta = item.vmid ?? item.usage;
  return (
    <Row
      depth={depth}
      icon={KIND_ICONS[item.kind]}
      name={item.name}
      current={selected === item.id}
      off={item.running === false}
      onSelect={() => onSelect(item.id)}
    >
      <Tags tags={item.tags} />
      {meta !== undefined && (
        <span className="meta">
          {meta}
          <Dot running={item.running} />
        </span>
      )}
    </Row>
  );
}

function Tree({
  selected,
  onSelect,
}: {
  selected: string;
  onSelect: (id: string) => void;
}) {
  const [root, setRoot] = useState(true);
  const [node, setNode] = useState(true);
  const { resources } = useDemo();
  const find = (id: string) => resources.find((item) => item.id === id);
  const prod = find("prod");
  return (
    <ul className="lp-tree">
      <Row
        depth={0}
        icon="buildings"
        name="Datacenter"
        current={selected === "root"}
        onSelect={() => onSelect("root")}
        caret={{ onToggle: () => setRoot(!root), open: root }}
      />
      {root && (
        <>
          <Row
            depth={1}
            icon="hardDrives"
            name="pt-test"
            current={selected === "pt-test"}
            onSelect={() => onSelect("pt-test")}
            caret={{ onToggle: () => setNode(!node), open: node }}
          >
            <span className="meta">
              <Dot running />
            </span>
          </Row>
          {node &&
            TREE_ORDER.map((id) => {
              const item = find(id);
              return item ? (
                <Leaf
                  key={id}
                  item={item}
                  depth={2}
                  selected={selected}
                  onSelect={onSelect}
                />
              ) : null;
            })}
          {prod && (
            <Leaf
              item={prod}
              depth={1}
              selected={selected}
              onSelect={onSelect}
            />
          )}
        </>
      )}
    </ul>
  );
}

const VIEWS = ["Server view", "Folder view", "Pool view", "Tag view"];

/** The resource tree, with the quick search above it and the account below. */
export function Sidebar({
  selected,
  onSelect,
  onSearch,
}: {
  selected: string;
  onSelect: (id: string) => void;
  onSearch: (item: Resource) => void;
}) {
  const [view, setView] = useState(VIEWS[0] ?? "");
  const toast = useToast();
  return (
    <aside
      aria-label="Resources"
      className="flex w-[260px] shrink-0 flex-col border-r border-(--line) bg-(--canvas) max-md:hidden"
    >
      <div className="flex h-[58px] shrink-0 items-center justify-between border-b border-(--line) px-5">
        <Wordmark />
        <span className="text-xs text-(--subtle) tabular-nums">9.3.1</span>
      </div>
      <div className="h-[58px] shrink-0 px-[11px] pt-3 pb-2.5">
        <QuickSearch onPick={onSearch} />
      </div>
      <div className="flex h-[33px] shrink-0 items-center justify-between px-[11px] pt-[7px]">
        <MenuButton
          label={view}
          align="left"
          items={VIEWS}
          onPick={setView}
          className="lp-btn ghost sm"
        >
          {view}
          <Icon name="caretUpDown" size={12} />
        </MenuButton>
        <button
          type="button"
          aria-label="Tree settings"
          onClick={() => toast("Tree settings are off in the demo.")}
          className="lp-btn ghost sm square"
        >
          <Icon name="sliders" size={12} />
        </button>
      </div>
      <nav
        aria-label="Resource tree"
        className="lp-fade min-h-0 flex-1 overflow-auto px-[11px] pt-[5px] pb-3"
      >
        <Tree selected={selected} onSelect={onSelect} />
      </nav>
      <div className="flex h-12 shrink-0 items-center justify-between border-t border-(--line) px-[11px]">
        <MenuButton
          label="Account"
          align="left"
          side="top"
          items={["My settings", "Password", "Two factor", "Log out"]}
          onPick={(what) => toast(`${what} is off in the demo.`)}
          className="lp-btn ghost sm"
        >
          <Icon name="user" size={14} />
          root@pam
          <Icon name="caretUpDown" size={12} />
        </MenuButton>
        <a
          href="https://pve.proxmox.com/pve-docs/"
          target="_blank"
          rel="noreferrer"
          aria-label="Documentation"
          className="lp-btn ghost sm square"
        >
          <Icon name="book" size={12} />
        </a>
      </div>
    </aside>
  );
}
