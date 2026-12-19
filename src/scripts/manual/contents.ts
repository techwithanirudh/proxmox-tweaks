import { icon } from "../lib/dom.ts";
import { $, $$, esc, here, make, words } from "./html.ts";

interface Section {
  el: HTMLElement;
  text: string;
  level: 1 | 2;
  /** A command in a reference page. */
  isCommand: boolean;
  /** A heading in capitals, as manual pages have. */
  isCaps: boolean;
}

/** Below the bar, where a section counts as being read. */
const READING = 112;

function readSections(): Section[] {
  const isReference = /\.\d\.html$/.test(here());
  const found = $$(
    "#content :is(h2,h3):not(.float), #content div.paragraph[id^=cli_]"
  );
  return found.map((el, i) => {
    const isCommand = el.tagName === "DIV";
    const text = words((isCommand && el.querySelector("strong")) || el);
    const isCaps = isReference && /^[A-Z][A-Z ]+$/.test(text);
    el.id ||= `_toc_${i}`;
    if (isCaps) {
      el.classList.add("pt-caps");
    }
    return { el, isCaps, isCommand, level: el.tagName === "H2" ? 1 : 2, text };
  });
}

const link = ({ el, isCaps, isCommand, level, text }: Section) =>
  `<a href="#${esc(el.id)}" class="l${level}${isCaps ? " caps" : ""}${isCommand ? " cli" : ""}">${esc(text)}</a>`;

/** Sections under their chapter. Those before the first chapter stand alone. */
function contentsHtml(sections: Section[]) {
  const alone: Section[] = [];
  const parts: { head: Section; inside: Section[] }[] = [];
  for (const section of sections) {
    if (section.level === 1) {
      parts.push({ head: section, inside: [] });
    } else {
      (parts.at(-1)?.inside ?? alone).push(section);
    }
  }
  return [
    ...alone.map((section) => link({ ...section, level: 1 })),
    ...parts.map(
      ({ head, inside }) =>
        `<div class="part">${link(head)}<div class="sub">${inside.map(link).join("")}</div></div>`
    ),
  ].join("");
}

/** The last section whose start is above the reading line. */
function findCurrent(sections: Section[]) {
  const atEnd =
    scrollY > 0 &&
    innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  if (atEnd) {
    return sections.length - 1;
  }
  let low = 0;
  let high = sections.length - 1;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (sections[middle].el.getBoundingClientRect().top <= READING) {
      low = middle;
    } else {
      high = middle - 1;
    }
  }
  return low;
}

/** Marks the section being read, and keeps it in view in the list. */
function followReading(aside: HTMLElement, sections: Section[]) {
  const links = [...aside.querySelectorAll("a")];
  let current = -1;
  let due = false;
  const mark = () => {
    due = false;
    const at = findCurrent(sections);
    if (at === current) {
      return;
    }
    links[current]?.removeAttribute("aria-current");
    aside.querySelector(".part.on")?.classList.remove("on");
    current = at;
    links[at].setAttribute("aria-current", "true");
    links[at].closest(".part")?.classList.add("on");
    const box = aside.getBoundingClientRect();
    const row = links[at].getBoundingClientRect();
    if (row.top < box.top + 60 || row.bottom > box.bottom - 60) {
      aside.scrollTop += row.top - box.top - box.height / 2;
    }
  };
  const onScroll = () => {
    if (!due) {
      due = true;
      requestAnimationFrame(mark);
    }
  };
  addEventListener("scroll", onScroll, { passive: true });
  mark();
}

/** "On this page", on the right, and above the text on a small screen. */
export function drawContents() {
  const sections = readSections();
  if (sections.length < 2) {
    return;
  }
  const html = contentsHtml(sections);
  const aside = make(
    `<nav class="pt-contents" aria-label="On this page"><p>On this page</p><div class="pt-track">${html}</div></nav>`
  );
  $(".pt-bar")?.after(aside);
  const inline = make<HTMLDetailsElement>(
    `<details class="pt-inline"><summary>On this page${icon("ph:caret-right", 14)}</summary><div>${html}</div></details>`
  );
  inline.addEventListener("click", ({ target }) => {
    if ((target as Element).closest("a")) {
      inline.open = false;
    }
  });
  $("#header")?.append(inline);
  followReading(aside, sections);
}
