"use client";
import { useEffect, useState } from "react";

import { byId } from "./data";
import type { Kind, Resource } from "./data";
import { Dialog, GroupedForm } from "./form";
import { Icon } from "./icon";
import { MenuButton } from "./menu";
import { NodePage } from "./pages";
import { ResourceSummary } from "./resource";
import { Dot, QuickSearch } from "./search";
import { Sidebar } from "./sidebar";
import { NodeSummary } from "./summary";
import { NODE_TABS, TabBar } from "./tabs";
import type { Tab } from "./tabs";
import { Tasks } from "./tasks";

const GUEST_TABS: Partial<Record<Kind, string[]>> = {
  lxc: [
    "Summary",
    "Console",
    "Resources",
    "Network",
    "DNS",
    "Options",
    "Backup",
    "Snapshots",
  ],
  qemu: [
    "Summary",
    "Console",
    "Hardware",
    "Cloud-Init",
    "Options",
    "Backup",
    "Snapshots",
  ],
};

const tabsOf = (item: Resource): Tab[] =>
  item.kind === "node"
    ? NODE_TABS
    : (GUEST_TABS[item.kind] ?? ["Summary"]).map((name) => ({ name }));

function useToast() {
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);
  return [toast, setToast] as const;
}

function Content({ item, page }: { item: Resource; page: string }) {
  if (page !== "Summary") {
    return <NodePage id={page} item={item} />;
  }
  return item.kind === "node" ? (
    <NodeSummary />
  ) : (
    <ResourceSummary item={item} />
  );
}

function CreateDialog({
  kind,
  onClose,
  onDone,
}: {
  kind: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const ct = kind === "Create CT";
  return (
    <Dialog
      title={ct ? "Create container" : "Create virtual machine"}
      action="Create"
      onClose={onClose}
      onDone={onDone}
    >
      <GroupedForm
        groups={[
          {
            fields: [
              { label: ct ? "CT ID" : "VM ID", value: ct ? "103" : "201" },
              {
                label: ct ? "Hostname" : "Name",
                placeholder: ct ? "cache" : "runner",
              },
            ],
          },
          ...(ct
            ? [
                {
                  fields: [
                    { label: "Password", type: "password" },
                    { label: "Confirm password", type: "password" },
                  ],
                  heading: "Sign-in",
                },
              ]
            : []),
          {
            fields: [{ label: "Resource pool", placeholder: "prod" }],
            folded: true,
            heading: "Advanced",
          },
        ]}
      />
    </Dialog>
  );
}

const SEPARATOR = (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className="flex-none text-(--inactive)"
  >
    <path
      d="M10.75 8.75L14.25 12L10.75 15.25"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** The title bar (components/_bars.scss): where you are, and Create. */
function TopBar({
  item,
  onRoot,
  onCreate,
}: {
  item: Resource;
  onRoot: () => void;
  onCreate: (kind: string) => void;
}) {
  const root = item.kind === "root";
  const datacenter = (
    <>
      <Icon name="buildings" />
      Datacenter
    </>
  );
  return (
    <header className="flex h-[58px] shrink-0 items-center justify-between gap-6 border-b border-(--line) px-6 text-sm">
      <nav aria-label="Location" className="flex min-w-0 items-center gap-1">
        {root ? (
          <b className="flex items-center gap-1 font-medium whitespace-nowrap">
            {datacenter}
          </b>
        ) : (
          <>
            <button
              type="button"
              onClick={onRoot}
              className="flex items-center gap-1 whitespace-nowrap text-(--subtle) transition-colors duration-[120ms] hover:text-(--text)"
            >
              {datacenter}
            </button>
            {SEPARATOR}
            <b className="truncate font-medium">{item.name}</b>
          </>
        )}
        {item.running !== undefined && (
          <span className="ml-1.5 flex">
            <Dot running={item.running} />
          </span>
        )}
      </nav>
      <MenuButton
        label="Create"
        items={[
          { icon: "desktop", key: "Create VM", label: "Virtual machine" },
          { icon: "cube", key: "Create CT", label: "Container" },
        ]}
        onPick={onCreate}
        className="lp-btn primary"
      >
        <Icon name="plus" size={14} />
        Create
        <Icon name="caretDown" size={12} className="dim" />
      </MenuButton>
    </header>
  );
}

function Actions({ onToast }: { onToast: (text: string) => void }) {
  return (
    <div className="flex shrink-0 items-center gap-2 max-sm:hidden">
      <MenuButton
        label="Power"
        items={["Reboot", "Shutdown"]}
        onPick={(what) =>
          onToast(`${what} is off in the demo. pt-test keeps running.`)
        }
        className="lp-btn"
      >
        <Icon name="power" size={14} />
        Power
        <Icon name="caretDown" size={12} className="dim" />
      </MenuButton>
      <MenuButton
        label="More actions"
        items={["Bulk start", "Bulk shutdown", "Bulk migrate"]}
        onPick={(what) => onToast(`${what} is off in the demo.`)}
        iconOnly
        className="lp-btn square"
      >
        <Icon name="dots" size={14} />
      </MenuButton>
    </div>
  );
}

/** The restyled node page, live: tree, quick search, tabs and menus, meters and charts. */
export function Mock() {
  const [selected, setSelected] = useState("pt-test");
  const [page, setPage] = useState("Summary");
  const [dialog, setDialog] = useState<string | null>(null);
  const [toast, setToast] = useToast();
  const item = byId(selected) ?? {
    id: "root",
    kind: "root" as const,
    name: "Datacenter",
  };
  const select = (id: string) => {
    setSelected(id);
    setPage("Summary");
  };

  return (
    <div className="relative flex h-full min-h-0 bg-(--canvas) text-(--text)">
      <Sidebar
        selected={selected}
        onSelect={select}
        onSearch={(found) => select(found.id)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          item={item}
          onRoot={() => select("root")}
          onCreate={setDialog}
        />
        <div className="border-b border-(--line) p-3 md:hidden">
          <QuickSearch onPick={(found) => select(found.id)} />
        </div>
        <div className="flex h-[58px] shrink-0 items-center justify-between gap-6 border-b border-(--line) px-6">
          <TabBar tabs={tabsOf(item)} page={page} onSelect={setPage} />
          {item.kind === "node" && <Actions onToast={setToast} />}
        </div>
        <section
          className="min-h-0 flex-1 [scrollbar-width:none] overflow-auto"
          aria-label={`${item.name}: ${page}`}
        >
          <Content item={item} page={page} />
        </section>
        <Tasks />
      </div>
      {dialog && (
        <CreateDialog
          kind={dialog}
          onClose={() => setDialog(null)}
          onDone={() => {
            setDialog(null);
            setToast("Nothing was created. This is a demo.");
          }}
        />
      )}
      <div
        role="status"
        className="pointer-events-none absolute right-4 bottom-4 z-50"
      >
        {toast && (
          <p className="lp-pop rounded-lg bg-(--layer) px-3.5 py-2.5 text-sm shadow-[var(--ring),var(--float)]">
            {toast}
          </p>
        )}
      </div>
    </div>
  );
}
