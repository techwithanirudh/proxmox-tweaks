"use client";
import { useDialog } from "../forms/dialog";
import type { ChoiceProps, LookParts, ShellProps } from "../forms/look";
import { Windows } from "../forms/windows";
import { useToast } from "../toast";
import { Btn, Check, Segments } from "./controls";
import { BOOK } from "./forms";
import { FORM_CSS } from "./formstyle";
import { Fa } from "./icon";
import { Tool } from "./tool";
import { StockViewer } from "./viewer";

export function Tabs({
  label,
  names,
  value,
  reach = names.length,
  onChange,
}: {
  label: string;
  names: string[];
  value: string;
  /** The last one that can be opened. */
  reach?: number;
  onChange: (name: string, at: number) => void;
}) {
  return (
    <div className="st-tabs" role="tablist" aria-label={label}>
      {names.map((name, i) => (
        <button
          key={name}
          type="button"
          role="tab"
          aria-selected={name === value}
          disabled={i > reach}
          onClick={() => onChange(name, i)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

const Choice = ({ small, options, ...rest }: ChoiceProps) =>
  small ? (
    <Segments look="primary" options={options} {...rest} />
  ) : (
    <Tabs names={options} {...rest} />
  );

const MAIN = { create: "Finish", next: "Next", save: "OK" };

function Foot({
  help,
  more,
  back,
  main,
  close,
  onClose,
}: Omit<ShellProps, "children" | "title" | "width">) {
  const toast = useToast();
  return (
    <footer className="fx-foot">
      {help && (
        <Btn
          label="Help"
          icon="question-circle"
          look="inline"
          onPress={() => toast("Help is off in the demo.")}
        />
      )}
      <span className="flex-1" />
      {more && (
        <Check after label="Advanced" on={more.on} onChange={more.set} />
      )}
      {back && (
        <Btn label="Back" look="primary" off={back.off} onPress={back.press} />
      )}
      {close && <Btn label="Close" look="primary" onPress={onClose} />}
      {main && (
        <Btn
          label={MAIN[main.kind]}
          look="primary"
          off={main.off}
          onPress={main.press}
        />
      )}
    </footer>
  );
}

/** A window as Proxmox draws it. */
export function Shell({
  title,
  width,
  height,
  reset,
  steps,
  onClose,
  children,
  ...foot
}: ShellProps) {
  const { id, panel } = useDialog(onClose);
  const { main, help, close } = foot;
  return (
    <div className="fx-mask">
      <div {...panel} className="fx-window" style={{ width }}>
        <header>
          <h3 id={id}>{title}</h3>
          {reset && (
            <Tool
              kind="undo"
              label="Reset"
              off={reset.off}
              onPress={reset.press}
            />
          )}
          <Tool kind="close" label="Close" onPress={onClose} />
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
          {steps && (
            <Tabs
              label="Steps"
              names={steps.names}
              value={steps.names[steps.at] ?? ""}
              reach={steps.reach}
              onChange={(_, at) => steps.go(at)}
            />
          )}
          <div className="fx-body" style={{ height }}>
            {children}
          </div>
          {(main || help || close) && <Foot {...foot} onClose={onClose} />}
          <button type="submit" hidden aria-label="Submit" />
        </form>
      </div>
    </div>
  );
}

const LOOK: LookParts = {
  Choice,
  Glyph: Fa,
  Shell,
  stock: true,
};

/** The window that is open over the stock demo. */
export default function StockWindows() {
  return (
    <Windows look={LOOK} book={BOOK} css={FORM_CSS} Viewer={StockViewer} />
  );
}
