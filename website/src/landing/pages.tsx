"use client";
import type { Resource } from "./data";
import { guestPage } from "./guestpages";
import { LogView } from "./log";
import { PAGES } from "./pagedata";
import type { Page } from "./pagedata";
import { pageTitle } from "./tabs";
import { Terminal } from "./terminal";

function Table({ page }: { page: Extract<Page, { kind: "table" }> }) {
  return (
    <div className="flex flex-col gap-3">
      {page.warning && (
        <p className="rounded-lg bg-(--warning-tint) px-4 py-3 text-sm leading-[19.25px] font-medium text-(--text-warning)">
          {page.warning}
        </p>
      )}
      <div className="lp-table">
        <table>
          <thead>
            <tr>
              {page.columns.map((column) => (
                <th key={column}>{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {page.rows.map((row) => (
              <tr key={row.join("|")}>
                {row.map((cell, i) => (
                  <td key={`${page.columns[i]}`}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {page.rows.length === 0 && (
          <p className="px-4 py-8 text-center text-sm text-(--subtle)">
            {page.empty}
          </p>
        )}
      </div>
    </div>
  );
}

function List({ rows }: { rows: [string, string][] }) {
  return (
    <div className="lp-plain px-5 py-4">
      <dl className="lp-facts">
        {rows.map(([key, value]) => (
          <div key={key} className="contents">
            <dt>{key}</dt>
            <dd>
              {value || <span className="text-(--placeholder)">None</span>}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Body({ page }: { page: Page }) {
  switch (page.kind) {
    case "table": {
      return <Table page={page} />;
    }
    case "list": {
      return <List rows={page.rows} />;
    }
    case "text": {
      return (
        <div className="flex flex-col gap-2">
          <p className="font-mono text-xs text-(--subtle)">{page.file}</p>
          <pre className="lp-plain overflow-auto px-5 py-4 font-mono text-[13px] leading-6">
            {page.text}
          </pre>
        </div>
      );
    }
    case "log": {
      return <LogView title="" height={360} />;
    }
    default: {
      return <Terminal />;
    }
  }
}

const EMPTY: Page = {
  columns: ["Name"],
  empty: "Nothing here yet.",
  kind: "table",
  rows: [],
};

/** Any page but a summary: the node's own, or a guest's. */
export function NodePage({
  id,
  item,
  padding = "p-6",
}: {
  id: string;
  item?: Resource;
  padding?: string;
}) {
  const title = pageTitle(id);
  const page =
    (item && item.kind !== "node" ? guestPage(item, id) : PAGES[id]) ?? EMPTY;
  return (
    <div
      className={`flex flex-col gap-4 ${padding} ${page.kind === "shell" ? "h-full" : ""}`}
    >
      {page.kind !== "shell" && (
        <h2 className="text-base leading-6 font-semibold">{title}</h2>
      )}
      <div className="min-h-0 flex-1">
        <Body page={page} />
      </div>
    </div>
  );
}
