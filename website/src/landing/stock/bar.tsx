"use client";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { useToast } from "../toast";
import { Btn, Check, Combo, Segments } from "./controls";
import type { Field, Tool } from "./data";
import { Fa } from "./icon";

/** A field of a toolbar, with its label before it. */
function BarField({
  field,
  query,
  onQuery,
}: {
  field: Field;
  query: string;
  onQuery: (query: string) => void;
}) {
  const { l: label, ph, v, k, off, w } = field;
  const name = label?.replace(":", "") ?? ph ?? "Search";
  const list = k === "pick" || k === "time";
  const inner = (
    <>
      {label && <span className="label">{label}</span>}
      {list ? (
        <Combo label={name} value={v ?? ""} options={[v ?? ""]} width="100%" />
      ) : (
        <span className="st-field">
          <input
            type="text"
            aria-label={name}
            placeholder={ph}
            disabled={off === 1}
            {...(k === "date"
              ? { defaultValue: v }
              : {
                  onChange: (event) => onQuery(event.target.value),
                  value: query,
                })}
          />
          {k === "date" && <Fa name="days" className="trigger" />}
        </span>
      )}
    </>
  );
  return (
    <span
      className={`st-named ${k ?? ""} ${off ? "off" : ""}`}
      style={{ width: w }}
    >
      {inner}
    </span>
  );
}

export interface BarState {
  /** Set once a row is chosen, which turns on the buttons that need one. */
  ready: boolean;
  query: string;
  segment: string;
  onQuery: (query: string) => void;
  onSegment: (segment: string) => void;
}

/** Buttons that stay off while a row is chosen: they need something the demo has no use for. */
const NEEDS_MORE =
  /^(Revert|Save|Apply|Arm HA|Take Snapshot|Clear Filter|Join Information|Node Maintenance|Delete Custom|Regenerate Image|Create$|Order Cert)/;

/** How far a toolbar that is too long for its panel has been moved, and the arrows that move it. */
function useOverflow(cut: boolean) {
  const list = useRef<HTMLDivElement>(null);
  const [extra, setExtra] = useState(0);
  const [at, setAt] = useState(0);
  useEffect(() => {
    const el = list.current;
    const bar = el?.parentElement?.parentElement;
    if (cut || !el || !bar) {
      return;
    }
    const observer = new ResizeObserver(() => {
      const width = bar.clientWidth;
      setExtra(el.scrollWidth > width - 16 ? el.scrollWidth - width + 48 : 0);
    });
    observer.observe(bar);
    return () => observer.disconnect();
  }, [cut]);
  const moved = Math.min(at, extra);
  const arrow = (name: string, by: number) =>
    extra > 0 && (
      <button
        type="button"
        aria-label={`Scroll the toolbar ${name}`}
        disabled={by < 0 ? moved === 0 : moved === extra}
        onClick={() => setAt(Math.min(extra, Math.max(0, moved + by)))}
        className={`more ${name}`}
      />
    );
  return { arrow, list, moved, over: extra > 0 };
}

/** A toolbar. A menu's lines that need a chosen row come alive with it. */
export function Bar({
  tools,
  state,
  onPress,
  children,
}: {
  tools: Tool[];
  state: BarState;
  /** Does what a button is for. False when the demo can't. */
  onPress?: (name: string) => boolean;
  children?: ReactNode;
}) {
  const toast = useToast();
  const [first] = tools;
  // Proxmox cuts a toolbar off instead when a name comes first in it
  const cut = typeof first === "object" && "l" in first;
  const { arrow, list, moved, over } = useOverflow(cut);
  const { ready, query, segment, onQuery, onSegment } = state;
  const say = (name: string) => {
    if (!onPress?.(name)) {
      toast(`${name} is off in the demo.`);
    }
  };
  const draw = (tool: Tool, i: number) => {
    if (tool === "->") {
      return <span key={i} className="flex-1" />;
    }
    if (tool === "|") {
      return <i key={i} className="line" />;
    }
    if ("b" in tool) {
      return (
        <Btn
          key={tool.b}
          label={tool.b}
          icon={tool.i}
          off={tool.off === 1 && (!ready || NEEDS_MORE.test(tool.b))}
          width={tool.w}
          menu={tool.menu}
          onPress={tool.menu && !tool.split ? undefined : () => say(tool.b)}
          onPick={say}
        />
      );
    }
    if ("seg" in tool) {
      return (
        <Segments
          key={i}
          options={tool.seg}
          value={segment || (tool.seg[0] ?? "")}
          onChange={onSegment}
        />
      );
    }
    if ("check" in tool) {
      return (
        <Check
          key={tool.check}
          label={tool.check}
          on={tool.on === 1}
          after={tool.after === 1}
        />
      );
    }
    if ("f" in tool) {
      return (
        <BarField key={i} field={tool.f} query={query} onQuery={onQuery} />
      );
    }
    return (
      <span key={i} className={tool.plain ? "" : "label"}>
        {tool.l}
      </span>
    );
  };
  return (
    <div className={`st-bar ${over ? "over" : ""}`}>
      {arrow("left", -120)}
      <div className="room">
        <div
          ref={list}
          className="tools"
          style={moved ? { translate: -moved } : undefined}
        >
          {tools.map(draw)}
          {children}
        </div>
      </div>
      {arrow("right", 120)}
    </div>
  );
}
