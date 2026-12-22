"use client";
import { useEffect, useRef, useState } from "react";

import { LIVE_LINES, LOG_LINES } from "./data";
import { Icon } from "./icon";
import { Select } from "./menu";
import { Segmented } from "./segmented";
import { useToast } from "./toast";

type Entry = [time: string, source: string, text: string];

const SPANS = [
  { label: "Last 5 minutes", minutes: 5 },
  { label: "Last 15 minutes", minutes: 15 },
  { label: "Last hour", minutes: 60 },
] as const;

/** Minutes past 11:00 for a "Dec 22 11:47:31" stamp. */
const minuteOf = (time: string) => Number(time.slice(10, 12));

export function useLive(on: boolean) {
  const [extra, setExtra] = useState<Entry[]>([]);
  useEffect(() => {
    if (!on) {
      return;
    }
    const timer = setInterval(() => {
      setExtra((lines) => {
        const n = lines.length;
        const seconds = 56 * 60 + 7 * n + 5;
        const stamp = `Dec 22 11:${String(Math.floor(seconds / 60) % 60).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
        const [source, text] = LIVE_LINES[n % LIVE_LINES.length] ?? ["", ""];
        const entry: Entry = [
          stamp,
          source,
          text.replace("{n}", String(256_120 + n * 431)),
        ];
        return [...lines, entry].slice(-40);
      });
    }, 2200);
    return () => clearInterval(timer);
  }, [on]);
  return extra;
}

function Highlight({ text, query }: { text: string; query: string }) {
  const at = query ? text.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (at < 0) {
    return <>{text}</>;
  }
  return (
    <>
      {text.slice(0, at)}
      <mark className="bg-brand/25 rounded-sm text-inherit">
        {text.slice(at, at + query.length)}
      </mark>
      {text.slice(at + query.length)}
    </>
  );
}

function Line({ line, query }: { line: Entry; query: string }) {
  const [time, source, text] = line;
  return (
    <div className="grid grid-cols-[144px_176px_1fr] gap-4 max-sm:grid-cols-[1fr] max-sm:gap-0 max-sm:py-1">
      <span className="truncate text-(--subtle)">{time}</span>
      <span className="truncate text-(--subtle)">{source}</span>
      <span className="break-words whitespace-pre-wrap">
        <Highlight text={text} query={query} />
      </span>
    </div>
  );
}

function SpanSelect({
  value,
  onChange,
}: {
  value: number;
  onChange: (minutes: number) => void;
}) {
  const find = (test: (option: (typeof SPANS)[number]) => boolean) =>
    SPANS.find(test) ?? SPANS[0];
  return (
    <Select
      label="Time span"
      options={SPANS.map((option) => option.label)}
      value={find((option) => option.minutes === value).label}
      onChange={(label) =>
        onChange(find((option) => option.label === label).minutes)
      }
      className="w-40!"
    />
  );
}

const BOX =
  "rounded-lg bg-(--base) shadow-[var(--ring),var(--lift)] px-5 py-4 font-mono text-[13px] leading-6 overflow-auto";

/** A firewall's log. It has no filter, and stays empty until a rule logs something. */
export function FirewallLog({ title, text }: { title: string; text?: string }) {
  const [mode, setMode] = useState("Live");
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base leading-6 font-semibold">{title}</h3>
        <Segmented
          label="Log mode"
          options={["Live", "Time span"]}
          value={mode}
          onChange={setMode}
          size="md"
        />
      </div>
      <div role="log" aria-label={title} className={`flex flex-1 ${BOX}`}>
        {text ?? (
          <p className="m-auto font-sans text-sm text-(--subtle)">
            Nothing logged
          </p>
        )}
      </div>
    </div>
  );
}

/** The system log: filter as you type, follow it live, or pick a time span. */
export function LogView({
  title = "System log",
  height = 280,
  initial = "",
  flush = false,
  grow = false,
  lines: fixed,
}: {
  /** Shows these in place of the node's log. */
  lines?: Entry[];
  flush?: boolean;
  /** Fills the page instead of taking `height`. */
  grow?: boolean;
  title?: string;
  height?: number;
  initial?: string;
}) {
  const toast = useToast();
  const [query, setQuery] = useState(initial);
  const [mode, setMode] = useState("Live");
  const [span, setSpan] = useState(15);
  const extra = useLive(mode === "Live" && !fixed);
  const box = useRef<HTMLDivElement>(null);
  const q = query.trim();
  const lines = [...(fixed ?? LOG_LINES), ...extra].filter(
    ([time, source, text]) =>
      (mode === "Live" || minuteOf(time) >= 56 - span) &&
      `${source} ${text}`.toLowerCase().includes(q.toLowerCase())
  );

  useEffect(() => {
    const el = box.current;
    if (el && el.scrollHeight - el.scrollTop - el.clientHeight < 60) {
      el.scrollTop = el.scrollHeight;
    }
  }, [extra.length]);

  return (
    <div
      className={`flex min-w-0 flex-col ${flush ? "h-full" : "gap-4"} ${grow ? "min-h-0 flex-1" : ""}`}
    >
      <div
        className={`flex flex-wrap items-center gap-2 ${flush ? "px-5 py-4" : ""}`}
      >
        {title && (
          <h3 className="mr-auto text-base leading-6 font-semibold">{title}</h3>
        )}
        {grow && (
          <button
            type="button"
            aria-label="More filters"
            onClick={() => toast("More filters is off in the demo.")}
            className="lp-btn square"
          >
            <Icon name="sliders" size={14} />
          </button>
        )}
        <label className="lp-field min-w-0 flex-1 basis-40 sm:max-w-56">
          <Icon name="search" />
          <input
            type="search"
            aria-label="Filter the log"
            placeholder="Filter"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <Segmented
          label="Log mode"
          options={["Live", "Time span"]}
          value={mode}
          onChange={setMode}
          size="md"
        />
        {mode === "Time span" && <SpanSelect value={span} onChange={setSpan} />}
      </div>
      <div
        ref={box}
        role="log"
        aria-label={title || "Log"}
        tabIndex={0}
        className={
          flush
            ? "lp-fade min-h-0 flex-1 overflow-auto border-t border-(--hairline) px-5 py-4 font-mono text-[13px] leading-6"
            : BOX
        }
        style={grow ? { flex: 1 } : { height: flush ? undefined : height }}
      >
        {lines.map((line, i) => (
          <Line key={`${line[0]}-${i}`} line={line} query={q} />
        ))}
        {lines.length === 0 && (
          <p className="py-6 text-center font-sans text-sm text-(--subtle)">
            {`No lines match “${q}”.`}
          </p>
        )}
      </div>
    </div>
  );
}
