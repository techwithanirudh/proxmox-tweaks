"use client";
import { useState } from "react";
import type { ReactNode } from "react";

import { useToast } from "../toast";
import { Btn, Check, Combo } from "./controls";
import { Grid } from "./grid";
import { CT, VM } from "./steps";
import type { FormLine, Step } from "./steps";
import { Tool } from "./tool";

function FieldLine({
  line,
  onSecret,
}: {
  line: FormLine;
  onSecret: (text: string) => void;
}) {
  if (line === "-") {
    return null;
  }
  if ("button" in line) {
    return <Btn label={line.button} look="primary self-start" />;
  }
  const { label } = line;
  const name = label.replace(":", "");
  let field: ReactNode;
  if ("pick" in line) {
    field = (
      <Combo
        label={name}
        value={line.pick}
        options={[line.pick || "prod"]}
        width="100%"
      />
    );
  } else if ("on" in line) {
    return (
      <div className="line">
        <Check label={label} on={line.on} after />
      </div>
    );
  } else if (line.type === "area") {
    field = <textarea aria-label={name} className="st-field area" />;
  } else {
    field = (
      <span className={`st-field ${line.type === "number" ? "spin" : ""}`}>
        <input
          type={line.type === "password" ? "password" : "text"}
          aria-label={name}
          autoComplete="off"
          placeholder={line.hint}
          defaultValue={line.value}
          required={name === "Password"}
          onChange={
            name === "Password"
              ? (event) => onSecret(event.target.value)
              : undefined
          }
        />
      </span>
    );
  }
  return (
    <div className="line">
      <span className="label">{label}</span>
      {field}
    </div>
  );
}

function Column({
  lines,
  onSecret,
}: {
  lines: FormLine[];
  onSecret: (text: string) => void;
}) {
  return (
    <div className="column">
      {lines.map((line, i) => (
        <FieldLine key={i} line={line} onSecret={onSecret} />
      ))}
    </div>
  );
}

const upTo = (lines: FormLine[]) =>
  lines.includes("-") ? lines.indexOf("-") : lines.length;

function Form({
  step,
  onSecret,
}: {
  step: Step;
  onSecret: (text: string) => void;
}) {
  const { left, right = [], below, tags } = step;
  const cut = upTo(left);
  const ruled = cut < left.length;
  // the rule crosses both columns, so what follows it starts a second pair of them
  const rightCut = ruled && left.length > cut + 1 ? 1 : right.length;
  return (
    <>
      <div className="pair">
        <Column lines={left.slice(0, cut)} onSecret={onSecret} />
        <Column lines={right.slice(0, rightCut)} onSecret={onSecret} />
      </div>
      {ruled && <hr />}
      {left.length > cut + 1 && (
        <div className="pair">
          <Column lines={left.slice(cut + 1)} onSecret={onSecret} />
          <Column lines={right.slice(rightCut)} onSecret={onSecret} />
        </div>
      )}
      {below && <Column lines={below} onSecret={onSecret} />}
      {tags && (
        <fieldset>
          <legend>Tags</legend>
          No Tags
          <Btn label="" icon="plus" look="add" />
        </fieldset>
      )}
    </>
  );
}

const confirmRows = (steps: Step[]) =>
  steps
    .flatMap((step) => [...step.left, ...(step.right ?? [])])
    .flatMap((line) => {
      if (line === "-" || !("label" in line)) {
        return [];
      }
      const value =
        ("pick" in line && line.pick) || ("value" in line && line.value);
      return value ? [[line.label.replace(":", "").toLowerCase(), value]] : [];
    });

/** The Create VM and Create CT windows, over a greyed-out page. */
export function Create({
  kind,
  onClose,
}: {
  kind: "VM" | "CT";
  onClose: () => void;
}) {
  const toast = useToast();
  const steps = kind === "VM" ? VM : CT;
  const [at, setAt] = useState(0);
  const [secret, setSecret] = useState("");
  const step = steps[at];
  const ready = kind === "VM" || secret.length > 4;
  const last = at === steps.length - 1;
  if (!step) {
    return null;
  }
  return (
    <div className="st-mask over">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={
          kind === "VM" ? "Create: Virtual Machine" : "Create: LXC Container"
        }
        className="st-dialog"
        onKeyDown={(event) => event.key === "Escape" && onClose()}
      >
        <header>
          <h3>
            {kind === "VM"
              ? "Create: Virtual Machine"
              : "Create: LXC Container"}
          </h3>
          <Tool kind="close" label="Close" onPress={onClose} />
        </header>
        <div className="st-tabs" role="tablist">
          {steps.map(({ name }, i) => (
            <button
              key={name}
              type="button"
              role="tab"
              aria-selected={i === at}
              disabled={i > at + (ready ? 1 : 0)}
              onClick={() => setAt(i)}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="form">
          {last ? (
            <Grid
              label="Settings"
              cols={[
                { t: "Key", w: 200 },
                { f: 1, t: "Value", w: 500 },
              ]}
              rows={confirmRows(steps)}
              wide={740}
              chosen={null}
              onChoose={() => {}}
            />
          ) : (
            <Form key={step.name} step={step} onSecret={setSecret} />
          )}
        </div>
        <footer>
          <Btn
            label="Help"
            icon="question-circle"
            look="inline"
            onPress={() => toast("Help is off in the demo.")}
          />
          <span className="flex-1" />
          <Check label="Advanced" on after />
          <Btn
            label="Back"
            look="primary"
            off={at === 0}
            onPress={() => setAt(at - 1)}
          />
          <Btn
            label={last ? "Finish" : "Next"}
            look="primary"
            off={!ready}
            onPress={() => {
              if (last) {
                onClose();
                toast(`Creating a ${kind} is off in the demo.`);
              } else {
                setAt(at + 1);
              }
            }}
          />
        </footer>
      </div>
    </div>
  );
}
