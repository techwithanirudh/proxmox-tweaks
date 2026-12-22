"use client";
import { useState } from "react";

import { EmptyCard, PageBar } from "./blocks";
import restyled from "./captures/restyled.json";
import { OPENS } from "./forms/open";
import { BOOK } from "./forms/restyled";
import { useRows } from "./forms/rows";
import type { Line } from "./forms/rows";
import { Icon } from "./icon";
import { liveRow, textOf } from "./pagedata";
import type { Page, Pages, Part, Row } from "./pagedata";
import { SHAPE, pageNow } from "./restyledrows";
import { useDemo } from "./state";
import { Table } from "./table";
import { Tools } from "./toolbar";
import type { Filters } from "./toolbar";

const PAGES = restyled as unknown as Pages;

const NO_ROWS: Row[] = [];

/** The rows that fit the block's filters. */
function filtered(all: Line<Row>[], part: Part, filters: Filters) {
  const query = filters.query.trim().toLowerCase();
  const states = part.tools?.find((tool) => tool.seg)?.seg;
  const state =
    states && filters.segment !== states[0] ? filters.segment : undefined;
  return all.filter(
    ({ row }) =>
      !Array.isArray(row) ||
      ((!query ||
        row.some((cell) => textOf(cell).toLowerCase().includes(query))) &&
        (!state || row.some((cell) => textOf(cell) === state)))
  );
}

function Hosts({ part }: { part: Part }) {
  const [saved, setSaved] = useState(part.edit ?? "");
  const [text, setText] = useState(saved);
  const changed = text !== saved;
  return (
    <div className="lp-part grow">
      <PageBar title={part.title ?? ""}>
        <button
          type="button"
          disabled={!changed}
          onClick={() => setText(saved)}
          className="lp-btn"
        >
          Revert
        </button>
        <button
          type="button"
          disabled={!changed}
          onClick={() => setSaved(text)}
          className="lp-btn"
        >
          Save
        </button>
      </PageBar>
      <textarea
        aria-label="Hosts file"
        spellCheck={false}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="lp-editor"
      />
    </div>
  );
}

function Card({ title, text }: { title: string; text: string }) {
  const [before, after] = text.split("www.proxmox.com");
  return (
    <div className="lp-note">
      {title && (
        <h3
          className={`text-base leading-6 font-semibold ${text ? "mb-2" : "border-b border-(--hairline) pb-1.5"}`}
        >
          {title}
        </h3>
      )}
      <p className={/^(No|Standalone)/.test(text) ? "text-(--subtle)" : ""}>
        {before}
        {after !== undefined && (
          <a
            href="https://www.proxmox.com/en/proxmox-virtual-environment/pricing"
            target="_blank"
            rel="noreferrer"
            className="lp-link"
          >
            www.proxmox.com
          </a>
        )}
        {after}
      </p>
    </div>
  );
}

/** What a block shows in place of rows. */
function Nothing({
  part,
  filtered: hidden,
}: {
  part: Part;
  filtered: boolean;
}) {
  const [icon, title, hint] = hidden
    ? (["search", "Nothing matches", "Change the filter to see more."] as const)
    : (part.empty ?? []);
  return icon && title ? (
    <EmptyCard icon={icon} title={title} hint={hint} />
  ) : null;
}

/** One titled block. `picked` is set when it lists what belongs to the row chosen in the block beside it. */
function PartView({
  owner,
  page,
  table,
  part,
  picked,
  onPicked,
  width,
}: {
  owner: string;
  page: string;
  /** Which of the page's tables this is. */
  table: number;
  part: Part;
  picked?: boolean;
  onPicked?: () => void;
  width?: string;
}) {
  const [filters, setFilters] = useState<Filters>({
    checked: true,
    query: "",
    segment: "",
  });
  const [chosen, setChosen] = useState<number | null>(null);
  const { resources } = useDemo();
  const { linesOf, open } = useRows(owner, page, BOOK);
  const rows = (picked && part.pick) || part.rows || NO_ROWS;
  const extra = (!filters.checked && part.extra) || NO_ROWS;
  const titles = part.cols?.map((col) => col.t) ?? [];
  const lines = linesOf([...rows, ...extra], table, titles, SHAPE).map(
    ({ id, row }) => ({ id, row: liveRow(row, resources) })
  );
  const shown = filtered(lines, part, filters);
  const openAt = (index: number | null) => {
    const { row, id } = (index !== null && shown[index]) || {};
    return Array.isArray(row) && open(titles, row.map(textOf), id);
  };
  const tools = {
    filters,
    onFilter: (change: Partial<Filters>) => {
      setChosen(null);
      setFilters({ ...filters, ...change });
    },
    onPress: (name: string) => OPENS.test(name) && openAt(chosen),
    ready: chosen !== null || Boolean(picked && !part.rows),
  };
  return (
    <div className="lp-part" style={{ width }}>
      {part.title && (
        <PageBar title={part.title} count={part.count}>
          {part.bar && <Tools tools={part.bar} {...tools} />}
        </PageBar>
      )}
      {part.tools && (
        <div className="flex flex-wrap items-center gap-4 pb-4">
          <Tools tools={part.tools} {...tools} />
        </div>
      )}
      {part.line && <p className="pb-4 text-sm">{part.line}</p>}
      {part.card && <Card title={part.card[0]} text={part.card[1]} />}
      {shown.length > 0 && (
        <Table
          part={part}
          rows={shown.map(({ row }) => row)}
          chosen={chosen}
          width={width ? undefined : part.w}
          onChoose={(index) => {
            setChosen(index);
            onPicked?.();
          }}
          onOpen={openAt}
        />
      )}
      {shown.length === 0 && <Nothing part={part} filtered={rows.length > 0} />}
    </div>
  );
}

function Parts({ owner, id, page }: { owner: string; id: string; page: Page }) {
  const [picked, setPicked] = useState(false);
  const total = page.parts.reduce((sum, part) => sum + (part.w ?? 0), 0);
  return page.parts.map((part, i) =>
    part.edit === undefined ? (
      <PartView
        key={`${part.title}-${i}`}
        owner={owner}
        page={id}
        table={page.parts.slice(0, i).filter((other) => other.cols).length}
        part={part}
        picked={i > 0 && picked}
        onPicked={() => setPicked(true)}
        width={page.side && `${((part.w ?? 0) / total) * 100}%`}
      />
    ) : (
      <Hosts key={part.title} part={part} />
    )
  );
}

/** Any page the userscript lays out as titles and tables, drawn from what it shows on a real server. */
export default function PageView({ id, page }: { id: string; page: string }) {
  const found = pageNow(PAGES, id, page, useDemo());
  if (!found) {
    return null;
  }
  const layout = found.side ? "side" : "";
  const many = found.parts.length > 1 && !found.side ? "many" : "";
  return (
    <div className={`lp-page ${layout} ${many}`}>
      {found.banner && (
        <div className="lp-banner">
          <Icon name="warning" />
          <div>
            <p>{found.banner[0]}</p>
            <p>{found.banner[1]}</p>
          </div>
        </div>
      )}
      <Parts owner={id} id={page} page={found} />
    </div>
  );
}
