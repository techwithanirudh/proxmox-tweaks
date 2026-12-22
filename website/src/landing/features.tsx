"use client";
import { Suspense, lazy, useState } from "react";
import type { ReactNode } from "react";

import { Shot } from "../components/shot";
import { Chart } from "./chart";
import { NODE_STATS, byId, series } from "./data";
import { GroupedForm } from "./form";
import { LogView } from "./log";
import { NODE_TABS } from "./nav";
import { QuickSearch } from "./search";
import { SpecialPage, isConsole, isSpecial } from "./special";
import { DemoState, useDemo } from "./state";
import { StatCard } from "./summary";
import { TabBar } from "./tabs";
import { ToastArea } from "./toast";
import { BLUE, PURPLE, TEAL } from "./usage";

const PageView = lazy(() => import("./page"));
const Windows = lazy(() => import("./window"));

function TabsPage({ page }: { page: string }) {
  if (page === "summary") {
    return (
      <div className="grid gap-4 p-px sm:grid-cols-3">
        {NODE_STATS.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>
    );
  }
  return isSpecial(page) ? (
    <SpecialPage item={byId("pt-test")} page={page} />
  ) : (
    <Suspense fallback={null}>
      <PageView key={page} id="pt-test" page={page} />
    </Suspense>
  );
}

/** The window a double-click on a row opens, inside the card. */
function OpenWindow() {
  const { opened } = useDemo();
  return (
    opened && (
      <Suspense fallback={null}>
        <Windows />
      </Suspense>
    )
  );
}

/** A page's tables run to the card's bottom edge and fade there. A shell fills the card from side to side. */
function TabsDemo() {
  const [page, setPage] = useState("network");
  return (
    <DemoState>
      <ToastArea>
        <div className="relative flex h-full flex-col">
          <div className="border-b border-(--hairline) px-4 py-3.5 sm:px-5">
            <TabBar tabs={NODE_TABS} page={page} onSelect={setPage} />
          </div>
          <div
            key={page}
            className={`lp-bare min-h-0 flex-1 text-sm ${isConsole(page) ? "[&>div]:p-4 [&>div]:text-[13px] [&>div]:leading-5 sm:[&>div]:px-5" : "lp-fade [scrollbar-width:none] overflow-auto overscroll-contain p-4 sm:p-5"}`}
          >
            <TabsPage page={page} />
          </div>
          <OpenWindow />
        </div>
      </ToastArea>
    </DemoState>
  );
}

const gib = (value: number) => `${value.toFixed(1)} GiB`;

function ChartDemo() {
  return (
    <Chart
      flush
      title="Memory usage"
      top={1.9}
      ticks={[0, 0.3, 0.6, 0.9, 1.2, 1.5, 1.8].map((value) => ({
        label: `${value} GiB`,
        value,
      }))}
      lines={[
        {
          color: BLUE,
          format: gib,
          name: "Used",
          values: series(21, 1.6, 0.1, [15, 20, 0.08]),
        },
        {
          color: PURPLE,
          format: gib,
          name: "ZFS ARC",
          values: series(22, 0.01, 0.01),
        },
        {
          color: TEAL,
          format: gib,
          name: "Available",
          values: series(23, 0.32, 0.08),
        },
      ]}
    />
  );
}

/** The Add user dialog, laid flat in the card: its header, groups and buttons, edge to edge. */
function DialogDemo() {
  return (
    <div className="flex h-full flex-col">
      <p className="border-b border-(--fill) px-5 py-4 text-base leading-6 font-medium">
        Add user
      </p>
      <div className="lp-fade min-h-0 flex-1 [scrollbar-width:none] overflow-auto overscroll-contain px-5 py-5 text-sm">
        <GroupedForm
          groups={[
            {
              check: "Enabled",
              fields: [
                { label: "User name", placeholder: "maya" },
                { label: "Realm", value: "Linux PAM" },
              ],
            },
            {
              fields: [
                { label: "First name", placeholder: "Maya" },
                { label: "Last name", placeholder: "Lind" },
                {
                  label: "E-Mail",
                  placeholder: "maya@example.com",
                  type: "email",
                },
              ],
              heading: "Contact details",
            },
            {
              fields: [
                { label: "Key IDs", placeholder: "None" },
                { label: "Comment", placeholder: "None" },
              ],
              folded: true,
              heading: "Advanced",
            },
          ]}
        />
      </div>
      <div className="flex justify-end gap-2 border-t border-(--fill) bg-(--elevated) px-5 py-3">
        <button
          type="button"
          className="lp-btn h-9! bg-transparent! shadow-none! hover:bg-(--tint)!"
        >
          Cancel
        </button>
        <button type="button" className="lp-btn primary h-9!">
          Add
        </button>
      </div>
    </div>
  );
}

const FEATURES: {
  name: string;
  text: string;
  demo: ReactNode;
  /** Fixed, so nothing a visitor does in one card moves the page. What doesn't fit scrolls inside it. */
  height: string;
}[] = [
  {
    demo: <TabsDemo />,
    height: "h-[440px]",
    name: "Tabs replace the second sidebar",
    text: "Network, DNS and the logs share the System tab.",
  },
  {
    demo: <QuickSearch inline />,
    height: "h-[440px]",
    name: "Quick search shows status",
    text: "Results show type, ID, tags and whether it's running.",
  },
  {
    demo: <ChartDemo />,
    height: "h-[360px] lg:h-[548px]",
    name: "Charts print their latest value",
    text: "Read the current number without pointing at the line.",
  },
  {
    demo: <DialogDemo />,
    height: "h-[548px]",
    name: "Dialogs are split into groups",
    text: "Sign-in, contact and advanced options get a heading.",
  },
  {
    demo: <LogView initial="started" flush />,
    height: "h-[400px]",
    name: "Logs keep their controls in one row",
    text: "Filter as you type, follow live or pick a time span.",
  },
  {
    demo: (
      <div className="h-full [&>img]:h-full [&>img]:object-cover [&>img]:object-top-left">
        <Shot
          name="manual"
          alt="Start page of the Proxmox VE manual, restyled"
          width={1200}
          height={720}
        />
      </div>
    ),
    height: "h-[220px] sm:h-[400px]",
    name: "The manual is restyled too",
    text: "The same manual, with a chapter list and a dark theme.",
  },
];

/**
 * The six changes, each with a small working copy where one is cheap. Each card spans two rows of the list's
 * grid, so the headers in a row share one height and the demos below them start on one line.
 */
export function Features() {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {FEATURES.map(({ name, text, demo, height }) => (
        <article
          key={name}
          className="row-span-2 grid min-w-0 grid-rows-subgrid gap-0 rounded-xl bg-(--recessed) ring ring-(--line)"
        >
          <div className="px-5 pt-5 pb-4 sm:px-6">
            <h3 className="font-semibold">{name}</h3>
            <p className="mt-1 text-pretty text-(--subtle)">{text}</p>
          </div>
          <div
            className={`-mx-px -mb-px min-w-0 overflow-hidden rounded-xl bg-(--base) ring ring-(--line) ${height}`}
          >
            {demo}
          </div>
        </article>
      ))}
    </div>
  );
}
