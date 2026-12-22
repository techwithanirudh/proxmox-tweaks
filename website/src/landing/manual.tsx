"use client";
import { useState } from "react";
import type { ReactNode } from "react";

import chapters from "./captures/manual.json";
import { Icon } from "./icon";
import type { IconName } from "./icon";

/** The manual's text marks code with backticks. */
function Prose({ text }: { text: string }) {
  return (
    <p className="mt-4 text-base leading-7 text-pretty">
      {text.split("`").map((part, i) =>
        i % 2 ? (
          <code
            key={i}
            className="rounded-[5px] bg-(--recessed) px-1 py-px font-mono text-[0.875em] [overflow-wrap:anywhere] shadow-[inset_0_0_0_1px_var(--hairline)]"
          >
            {part}
          </code>
        ) : (
          part
        )
      )}
    </p>
  );
}

const Title = ({ children }: { children: ReactNode }) => (
  <h4 className="text-[28px] leading-[1.25] font-semibold tracking-[-0.025em] text-balance sm:text-[35px]">
    {children}
  </h4>
);

/** The start page. Its second column runs off the card's edge, as the page does in a narrow window. */
function Overview({ onOpen }: { onOpen: (title: string) => void }) {
  return (
    <>
      <Title>Proxmox VE documentation</Title>
      <p className="mt-3 text-[13px] leading-5 text-(--subtle)">
        Version 9.3.1
        <i className="mx-3 inline-block h-3 w-px bg-(--line) align-[-1px]" />
        Updated Nov 25, 2026
      </p>
      <h5 className="mt-10 mb-4 text-lg leading-[27px] font-semibold tracking-[-0.01em]">
        Guide
      </h5>
      <div className="grid auto-rows-fr gap-3 sm:w-max sm:grid-cols-[repeat(2,320px)]">
        {chapters.map(({ about, icon, title }) => (
          <button
            key={title}
            type="button"
            onClick={() => onOpen(title)}
            className="flex flex-col rounded-lg p-4 text-left shadow-(--ring) hover:bg-(--row-over)"
          >
            <Icon
              name={icon as IconName}
              size={20}
              className="mb-3 text-(--subtle)"
            />
            <b className="text-sm leading-5 font-semibold">{title}</b>
            <span className="mt-1 text-[13px] leading-5 text-(--subtle)">
              {about}
            </span>
          </button>
        ))}
      </div>
    </>
  );
}

/** The restyled manual: its start page, and how each chapter begins. */
export function ManualDemo() {
  const [open, setOpen] = useState("");
  const chapter = chapters.find(({ title }) => title === open);
  return (
    <div
      key={open}
      className="lp-fade h-full [scrollbar-width:none] overflow-auto overscroll-contain"
    >
      <div className="overflow-x-clip p-5 sm:p-8">
        {chapter ? (
          <>
            <p className="mb-3 flex items-center gap-1.5 text-xs leading-4 font-medium">
              <button
                type="button"
                onClick={() => setOpen("")}
                className="text-(--subtle) hover:text-(--text)"
              >
                Documentation
              </button>
              <Icon name="caretRight" size={12} className="text-(--subtle)" />
              {chapter.title}
            </p>
            <Title>{chapter.title}</Title>
            {chapter.intro.map((text) => (
              <Prose key={text} text={text} />
            ))}
            {chapter.sections.map(({ heading, text }) => (
              <section key={heading} className="mt-10">
                <h5 className="text-[22px] leading-[1.4] font-semibold tracking-[-0.015em]">
                  {heading}
                </h5>
                <Prose text={text} />
              </section>
            ))}
          </>
        ) : (
          <Overview onOpen={setOpen} />
        )}
      </div>
    </div>
  );
}
