"use client";
import { useEffect, useRef, useState } from "react";

import { LIVE_LINES, LOG_LINES } from "./data";
import { Icon } from "./icon";
import { Segmented } from "./segmented";

type Entry = [time: string, source: string, text: string];

const SPANS = [
  { label: "Last 5 minutes", minutes: 5 },
  { label: "Last 15 minutes", minutes: 15 },
  { label: "Last hour", minutes: 60 },
];

/** Minutes past 02:00 for a "Dec 19 02:47:31" stamp. */
const minuteOf = (time: string) => Number(time.slice(10, 12));

function useLive(on: boolean) {
  const [extra, setExtra] = useState<Entry[]>([]);
  useEffect(() => {
    if (!on) {
      return;
    }
    const timer = setInterval(() => {
      setExtra((lines) => {
        const n = lines.length;
        const seconds = 56 * 60 + 7 * n + 5;
        const stamp = `Dec 19 02:${String(Math.floor(seconds / 60) % 60).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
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

/** The system log: filter as you type, follow it live, or pick a time span. */
export function LogView({
  title = "System log",
  height = 280,
  initial = "",
  flush = false,
}: {
  flush?: boolean;
  title?: string;
  height?: number;
  initial?: string;
}) {
  const [query, setQuery] = useState(initial);
  const [mode, setMode] = useState("Live");
  const [span, setSpan] = useState(15);
  const extra = useLive(mode === "Live");
  const box = useRef<HTMLDivElement>(null);
  const q = query.trim();
  const lines = [...LOG_LINES, ...extra].filter(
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
    <div className={`flex min-w-0 flex-col ${flush ? "h-full" : "gap-4"}`}>
      <div
        className={`flex flex-wrap items-center gap-2 ${flush ? "px-5 py-4" : ""}`}
      >
        {title && (
          <h3 className="mr-auto text-base leading-6 font-semibold">{title}</h3>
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
        {mode === "Time span" && (
          <select
            aria-label="Time span"
            value={span}
            onChange={(event) => setSpan(Number(event.target.value))}
            className="lp-select w-40!"
          >
            {SPANS.map((option) => (
              <option key={option.minutes} value={option.minutes}>
                {option.label}
              </option>
            ))}
          </select>
        )}
      </div>
      <div
        ref={box}
        role="log"
        aria-label={title || "Log"}
        tabIndex={0}
        className={`lp-fade overflow-auto px-5 py-4 font-mono text-[13px] leading-6 ${flush ? "min-h-0 flex-1 border-t border-(--hairline)" : "lp-plain"}`}
        style={flush ? { flexBasis: height } : { height }}
      >
        {lines.map(([time, source, text], i) => (
          <div
            key={`${time}-${i}`}
            className="grid grid-cols-[144px_176px_1fr] gap-4 max-sm:grid-cols-[1fr] max-sm:gap-0 max-sm:py-1"
          >
            <span className="truncate text-(--subtle)">{time}</span>
            <span className="truncate text-(--subtle)">{source}</span>
            <span className="break-words whitespace-pre-wrap">
              <Highlight text={text} query={q} />
            </span>
          </div>
        ))}
        {lines.length === 0 && (
          <p className="py-6 text-center font-sans text-sm text-(--subtle)">
            No lines match “{q}”.
          </p>
        )}
      </div>
    </div>
  );
}
