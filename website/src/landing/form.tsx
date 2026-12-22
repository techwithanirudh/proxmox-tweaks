"use client";
import { useEffect, useId, useRef, useState } from "react";

import { Icon } from "./icon";

export interface Field {
  label: string;
  placeholder?: string;
  value?: string;
  type?: string;
  wide?: boolean;
}

export interface Group {
  heading?: string;
  fields: Field[];
  check?: string;
  folded?: boolean;
}

function Input({ field }: { field: Field }) {
  const id = useId();
  return (
    <div className={`flex flex-col gap-2 ${field.wide ? "col-span-full" : ""}`}>
      <label htmlFor={id} className="text-sm leading-[21px] font-medium">
        {field.label}
      </label>
      <span className="lp-field">
        <input
          id={id}
          type={field.type ?? "text"}
          defaultValue={field.value}
          placeholder={field.placeholder}
          className="h-9!"
        />
      </span>
    </div>
  );
}

function GroupView({ group }: { group: Group }) {
  const [open, setOpen] = useState(!group.folded);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open && group.folded) {
      const scroller = root.current?.closest(".lp-fade");
      scroller?.scrollTo({ behavior: "smooth", top: scroller.scrollHeight });
    }
  }, [open, group.folded]);
  const heading = group.folded ? (
    <button
      type="button"
      aria-expanded={open}
      onClick={() => setOpen(!open)}
      className="-mx-1 flex items-center gap-1.5 rounded-md px-1 text-[15px] leading-5 font-semibold hover:bg-(--tint)"
    >
      {group.heading}
      <Icon
        name="caretDown"
        size={12}
        className={`text-(--subtle) transition-transform duration-150 ease-(--ease) ${open ? "" : "-rotate-90"}`}
      />
    </button>
  ) : (
    <h4 className="text-[15px] leading-5 font-semibold">{group.heading}</h4>
  );
  return (
    <div
      ref={root}
      className="flex flex-col gap-3.5 border-t border-(--hairline) pt-[18px] first:border-0 first:pt-0"
    >
      {group.heading && <div className="flex">{heading}</div>}
      {open && (
        <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
          {group.fields.map((field) => (
            <Input key={field.label} field={field} />
          ))}
          {group.check && (
            <label className="col-span-full flex cursor-pointer items-center gap-2 text-sm leading-[21px]">
              <input type="checkbox" defaultChecked className="peer sr-only" />
              <span className="flex size-4 items-center justify-center rounded-[4px] bg-(--base) text-(--on-contrast) shadow-(--ring) peer-checked:bg-(--contrast) peer-checked:shadow-[0_0_0_1px_var(--contrast)] peer-focus-visible:outline-2 peer-focus-visible:outline-(--brand) [&>*]:invisible peer-checked:[&>*]:visible">
                <Icon name="check" size={12} />
              </span>
              {group.check}
            </label>
          )}
        </div>
      )}
    </div>
  );
}

/** A form in groups: each one has a heading and a line above it. */
export function GroupedForm({ groups }: { groups: Group[] }) {
  return (
    <div className="flex flex-col gap-5">
      {groups.map((group) => (
        <GroupView key={group.heading ?? "main"} group={group} />
      ))}
    </div>
  );
}
