"use client";
import { useEffect, useRef } from "react";

import { useDialog } from "./forms/dialog";
import type { ChoiceProps, LookParts, ShellProps } from "./forms/look";
import { BOOK } from "./forms/restyled";
import { Windows } from "./forms/windows";
import { Icon } from "./icon";
import type { IconName } from "./icon";
import { Segmented, usePlate } from "./segmented";
import { useToast } from "./toast";
import { RestyledViewer } from "./viewer";
import { WINDOW_CSS } from "./windowstyle";

/** Proxmox's icon names and the icons the script shows in their place. */
const GLYPHS: Record<string, [name: IconName, size: number]> = {
  check: ["check", 12],
  "cloud-download": ["cloudDown", 16],
  "pencil-square-o": ["pencil", 16],
  plus: ["plus", 14],
  "plus-circle": ["plus", 16],
  refresh: ["arrowClockwise", 16],
  times: ["x", 12],
  "trash-o": ["trash", 16],
};

function Glyph({ name }: { name: string }) {
  const [icon, size] = GLYPHS[name] ?? [];
  return icon ? <Icon name={icon} size={size} /> : null;
}

const Choice = ({ label, options, value, onChange }: ChoiceProps) => (
  <Segmented size="md" {...{ label, onChange, options, value }} />
);

function Steps({ names, at, reach, go }: NonNullable<ShellProps["steps"]>) {
  const track = useRef<HTMLDivElement>(null);
  usePlate(track, names[at] ?? "");
  // on a phone the steps scroll sideways
  useEffect(() => {
    const row = track.current?.parentElement;
    const tab = track.current?.querySelectorAll("button")[at];
    if (row && tab) {
      row.scrollLeft = tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2;
    }
  }, [at]);
  return (
    <div className="fx-steps">
      <div ref={track} role="tablist" aria-label="Steps" className="lp-tabs">
        <span className="lp-plate" aria-hidden="true" />
        {names.map((name, i) => (
          <button
            key={name}
            type="button"
            role="tab"
            aria-selected={i === at}
            disabled={i > reach}
            onClick={() => go(i)}
            className="lp-tab"
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

function More({ on, set }: NonNullable<ShellProps["more"]>) {
  return (
    <label className="fx-more">
      <input
        type="checkbox"
        checked={on}
        onChange={() => set(!on)}
        className="peer sr-only"
      />
      <span className="lp-check">
        <Icon name="check" size={12} />
      </span>
      Show advanced options
    </label>
  );
}

const MAIN = { create: "Create", next: "Next", save: "Save" };

function Foot({
  help,
  back,
  main,
  onClose,
}: Pick<ShellProps, "back" | "help" | "main" | "onClose">) {
  const toast = useToast();
  return (
    <footer className="fx-foot">
      <button type="button" onClick={onClose} className="lp-btn plain">
        {main ? "Cancel" : "Close"}
      </button>
      {help && (
        <button
          type="button"
          aria-label="Help"
          onClick={() => toast("Help is off in the demo.")}
          className="lp-btn plain"
        >
          <Icon name="question" />
        </button>
      )}
      <span className="flex-1" />
      {back && !back.off && (
        <button type="button" onClick={back.press} className="lp-btn">
          Back
        </button>
      )}
      {main && (
        <button type="submit" disabled={main.off} className="lp-btn primary">
          {MAIN[main.kind]}
        </button>
      )}
    </footer>
  );
}

/** A window as the script draws it. It is as tall as its form, up to the height of the demo. */
export function Shell({
  title,
  note,
  width,
  height,
  more,
  reset,
  steps,
  close,
  children,
  ...foot
}: ShellProps) {
  const { onClose, main, help } = foot;
  const { id, panel } = useDialog(onClose);
  return (
    <div className={`fx-mask ${steps ? "wizard" : ""}`}>
      <div
        {...panel}
        className={`fx-window ${more ? "more" : ""}`}
        style={{ width }}
      >
        <header>
          <div>
            <h3 id={id}>{title}</h3>
            {note && <p>{note}</p>}
          </div>
          {reset && (
            <button
              type="button"
              aria-label="Reset"
              disabled={reset.off}
              onClick={reset.press}
              className="fx-tool"
            >
              <Icon name="reset" />
            </button>
          )}
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="fx-tool"
          >
            <Icon name="x" />
          </button>
        </header>
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            if (!main?.off) {
              main?.press();
            }
          }}
        >
          <div className="fx-body">
            {steps && <Steps {...steps} />}
            <div
              className={`fx-scroll ${height ? "" : "lp-fade"}`}
              style={{ height }}
            >
              {children}
            </div>
            {more && <More {...more} />}
          </div>
          {(main || help || close) && <Foot {...foot} />}
        </form>
      </div>
    </div>
  );
}

const LOOK: LookParts = { Choice, Glyph, Shell, stock: false };

/** The window that is open over the restyled demo. */
export default function RestyledWindows() {
  return (
    <Windows look={LOOK} book={BOOK} css={WINDOW_CSS} Viewer={RestyledViewer} />
  );
}
