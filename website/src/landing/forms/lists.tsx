"use client";
import { useState } from "react";

import { TAG_COLORS } from "../data";
import { diskName, disksOf } from "./disks";
import { at } from "./fields";
import type { FieldProps } from "./fields";
import { useLook } from "./look";

/** A table in a window. The ones on a wizard's last page list what was chosen. */
export function Table({
  item: { b, cols = [], rows = [], n, off, t },
}: Pick<FieldProps, "item">) {
  const columns = {
    gridTemplateColumns: cols.map(([, width]) => `${width}fr`).join(" "),
  };
  return (
    <div
      role="table"
      aria-label={n ?? "Rows"}
      className={`fx-table ${off ? "off" : ""}`}
      style={at(b)}
    >
      <div role="row" className="head" style={columns}>
        {cols.map(([title], i) => (
          <span key={`${title}-${i}`} role="columnheader">
            {title}
          </span>
        ))}
      </div>
      <div className="rows">
        {t && <p>{t}</p>}
        {rows.map((row, i) => (
          <div key={i} role="row" style={columns}>
            {cols.map(([title], at_) => (
              <span key={`${title}-${at_}`} role="cell" title={row[at_]}>
                {row[at_]}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

const FLAG_STATES = ["Off", "Default", "On"];

/** The CPU flags. Each one is off, on, or left to the CPU type. */
export function Flags({ item, state }: FieldProps) {
  const { Choice, stock } = useLook();
  const [first, ...rest] = ["Value", "Flag", "Description"];
  return (
    <div className="fx-table flags" style={at(item.b)}>
      <div className="head">
        <span>{first}</span>
        {rest.map((title) => (
          <span key={title}>{title}</span>
        ))}
        <span>{stock ? "Supported On" : "Nodes"}</span>
      </div>
      <div className="rows">
        {item.rows?.map(([flag = "", text = "", nodes = ""]) => (
          <div key={flag}>
            <span>
              <Choice
                small
                label={flag}
                options={FLAG_STATES}
                value={state.text(`flag ${flag}`) || "Default"}
                onChange={(value) =>
                  state.set(`flag ${flag}`, value === "Default" ? "" : value)
                }
              />
            </span>
            <span>{flag}</span>
            <span title={text}>
              <span>{text}</span>
            </span>
            <span>{nodes}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** The disks of a new guest. Each has its own fields. */
export function Disks({ item, state }: FieldProps) {
  const { Glyph } = useLook();
  const disks = disksOf(state);
  const now = state.text("#disk");
  const remove = (disk: string) => {
    const left = disks.filter((other) => other !== disk);
    state.set("#disks", left.join(","));
    state.set("#disk", left[0] === "0" ? "" : (left[0] ?? ""));
  };
  return (
    <div className="fx-disks" style={at(item.b)}>
      {disks.map((disk) => {
        const on = (now || "0") === disk;
        const name = diskName(state, disk);
        return (
          <span key={disk} data-on={on}>
            <button
              type="button"
              aria-pressed={on}
              onClick={() => state.set("#disk", disk === "0" ? "" : disk)}
            >
              {name}
            </button>
            <button
              type="button"
              aria-label={`Remove ${name}`}
              disabled={name === "rootfs" || disks.length === 1}
              onClick={() => remove(disk)}
              className="remove"
            >
              <Glyph name="trash-o" />
            </button>
          </span>
        );
      })}
    </div>
  );
}

/** The tags of a new guest. */
export function Tags({ item, state }: FieldProps) {
  const { Glyph, stock } = useLook();
  const [typing, setTyping] = useState(false);
  const tags = state.text("tags").split(",").filter(Boolean);
  const keep = (text: string) => {
    const tag = text
      .trim()
      .toLowerCase()
      .replaceAll(/[^\w.-]/g, "");
    setTyping(false);
    if (tag && !tags.includes(tag)) {
      state.set("tags", [...tags, tag].join(","));
    }
  };
  return (
    <fieldset className="fx-tags" style={at(item.b)}>
      <legend>Tags</legend>
      {tags.map((tag) => (
        <span key={tag} className="tag">
          <i style={{ background: TAG_COLORS[tag] ?? "#888" }} />
          {tag}
          <button
            type="button"
            aria-label={`Remove ${tag}`}
            onClick={() =>
              state.set("tags", tags.filter((other) => other !== tag).join(","))
            }
          >
            <Glyph name="times" />
          </button>
        </span>
      ))}
      {stock && !tags.length && !typing && <span>No Tags</span>}
      {typing ? (
        <input
          ref={(el) => el?.focus({ preventScroll: true })}
          aria-label="New tag"
          onBlur={(event) => keep(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              keep(event.currentTarget.value);
            } else if (event.key === "Escape") {
              event.stopPropagation();
              setTyping(false);
            }
          }}
        />
      ) : (
        <button
          type="button"
          aria-label="Add tag"
          onClick={() => setTyping(true)}
          className="add"
        >
          <Glyph name="plus" />
          {!stock && "Add tag"}
        </button>
      )}
    </fieldset>
  );
}
