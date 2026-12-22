"use client";
import { useRef, useState } from "react";

import { EmptyCard, PageBar } from "./blocks";
import restyled from "./captures/restyled.json";
import { Dialog } from "./form";
import { Icon } from "./icon";
import { liveRow, pageOf, textOf } from "./pagedata";
import type { Page, Pages, Part, Row } from "./pagedata";
import { useDemo } from "./state";
import { Table } from "./table";
import { Tools } from "./toolbar";
import type { Filters } from "./toolbar";

const PAGES = restyled as unknown as Pages;

function filtered(part: Part, filters: Filters) {
  const query = filters.query.trim().toLowerCase();
  const states = part.tools?.find((tool) => tool.seg)?.seg;
  const state =
    states && filters.segment !== states[0] ? filters.segment : undefined;
  const rows = [
    ...(part.rows ?? []),
    ...(filters.checked ? [] : (part.extra ?? [])),
  ];
  return rows.filter(
    (row) =>
      !Array.isArray(row) ||
      ((!query ||
        row.some((cell) => textOf(cell).toLowerCase().includes(query))) &&
        (!state || row.some((cell) => textOf(cell) === state)))
  );
}

/** Edits one value of a Name and Value list, and keeps it until the page closes. */
function EditValue({
  name,
  value,
  onClose,
  onSave,
}: {
  name: string;
  value: string;
  onClose: () => void;
  onSave: (value: string) => void;
}) {
  const field = useRef<HTMLInputElement>(null);
  return (
    <Dialog
      title={`Edit ${name[0]?.toLowerCase()}${name.slice(1)}`}
      action="Save"
      onClose={onClose}
      onDone={() => onSave(field.current?.value ?? value)}
    >
      <label className="flex flex-col gap-2 font-medium">
        {name}
        <span className="lp-field font-normal">
          <input ref={field} defaultValue={value} className="h-9!" />
        </span>
      </label>
    </Dialog>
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

/** Keeps the values the visitor changed in a Name and Value list. */
function withValues(rows: Row[], values: Record<string, string>) {
  return rows.map((row) => {
    const name = Array.isArray(row) ? textOf(row[0]) : "";
    const value = values[name];
    return Array.isArray(row) && value !== undefined && row[0] !== undefined
      ? [row[0], { sub: 1 as const, t: value }]
      : row;
  });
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
  part,
  picked,
  onPicked,
  width,
}: {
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
  const [values, setValues] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState(false);
  const source = picked && part.pick ? { ...part, rows: part.pick } : part;
  const { resources } = useDemo();
  const all = withValues(filtered(source, filters), values).map((line) =>
    liveRow(line, resources)
  );
  const row = chosen === null ? undefined : all[chosen];
  const cells = Array.isArray(row) ? row : [];
  const listed = Boolean(source.rows?.length);
  const tools = {
    filters,
    onFilter: (change: Partial<Filters>) => {
      setChosen(null);
      setFilters({ ...filters, ...change });
    },
    onPress: (name: string) => {
      const edits = name === "Edit" && part.plain && cells.length > 0;
      if (edits) {
        setEditing(true);
      }
      return Boolean(edits);
    },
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
      {listed && all.length > 0 && (
        <Table
          part={part}
          rows={all}
          chosen={chosen}
          width={width ? undefined : part.w}
          onChoose={(index) => {
            setChosen(index);
            onPicked?.();
          }}
        />
      )}
      {all.length === 0 && <Nothing part={part} filtered={listed} />}
      {editing && (
        <EditValue
          name={textOf(cells[0])}
          value={textOf(cells[1])}
          onClose={() => setEditing(false)}
          onSave={(value) => {
            setValues({ ...values, [textOf(cells[0])]: value });
            setEditing(false);
          }}
        />
      )}
    </div>
  );
}

function Parts({ page }: { page: Page }) {
  const [picked, setPicked] = useState(false);
  const total = page.parts.reduce((sum, part) => sum + (part.w ?? 0), 0);
  return page.parts.map((part, i) =>
    part.edit === undefined ? (
      <PartView
        key={`${part.title}-${i}`}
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
  const found = pageOf(PAGES, id, page);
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
      <Parts page={found} />
    </div>
  );
}
