"use client";
import { Suspense, lazy, useState } from "react";

import { Actions } from "./actions";
import { CreateDialog } from "./create";
import type { Resource } from "./data";
import { Icon } from "./icon";
import { MenuButton } from "./menu";
import { pageName, tabsOf } from "./nav";
import { Summary } from "./resource";
import { Dot, QuickSearch } from "./search";
import { Sidebar } from "./sidebar";
import { SpecialPage, isSpecial } from "./special";
import { useDemo } from "./state";
import { TabBar } from "./tabs";
import { Tasks } from "./tasks";
import { ToastArea, useToast } from "./toast";

const PageView = lazy(() => import("./page"));

function Content({ item, page }: { item: Resource; page: string }) {
  if (page === "summary") {
    return <Summary item={item} />;
  }
  if (isSpecial(page)) {
    return <SpecialPage item={item} page={page} />;
  }
  return (
    <Suspense fallback={null}>
      <PageView key={`${item.id}#${page}`} id={item.id} page={page} />
    </Suspense>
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
  onNode,
  onCreate,
}: {
  item: Resource;
  onRoot: () => void;
  onNode: () => void;
  onCreate: (kind: string) => void;
}) {
  const root = item.kind === "root";
  const inNode = !root && item.kind !== "node" && item.kind !== "pool";
  const crumb =
    "flex items-center gap-1 whitespace-nowrap text-(--subtle) transition-colors duration-[120ms] hover:text-(--text)";
  const datacenter = (
    <>
      <Icon name="buildings" />
      <span className={inNode ? "max-sm:sr-only" : ""}>Datacenter</span>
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
            <button type="button" onClick={onRoot} className={crumb}>
              {datacenter}
            </button>
            {SEPARATOR}
            {inNode && (
              <>
                <button
                  type="button"
                  onClick={onNode}
                  className={`${crumb} max-sm:hidden`}
                >
                  pt-test
                </button>
                <span className="flex max-sm:hidden">{SEPARATOR}</span>
              </>
            )}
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

function Window() {
  const { item, page, open, select } = useDemo();
  const [dialog, setDialog] = useState<string | null>(null);
  const toast = useToast();
  return (
    <div className="relative flex h-full min-h-0 bg-(--canvas) text-(--text)">
      <Sidebar
        selected={item.id}
        onSelect={select}
        onSearch={(found) => select(found.id)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          item={item}
          onRoot={() => select("root")}
          onNode={() => select("pt-test")}
          onCreate={setDialog}
        />
        <div className="border-b border-(--line) p-3 md:hidden">
          <QuickSearch onPick={(found) => select(found.id)} />
        </div>
        <div className="flex h-[58px] shrink-0 items-center justify-between gap-6 border-b border-(--line) px-6">
          <TabBar tabs={tabsOf(item)} page={page} onSelect={open} />
          <Actions item={item} />
        </div>
        <section
          className="min-h-0 flex-1 [scrollbar-width:none] overflow-auto"
          aria-label={`${item.name}: ${pageName(item, page)}`}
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
            toast("Nothing was created. This is a demo.");
          }}
        />
      )}
    </div>
  );
}

/** The restyled interface, live: tree, quick search, every tab and page, menus, meters and charts. */
export function Mock() {
  return (
    <ToastArea>
      <Window />
    </ToastArea>
  );
}
