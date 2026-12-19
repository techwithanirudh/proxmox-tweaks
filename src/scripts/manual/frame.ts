import { icon } from "../lib/dom.ts";
import type { Chapter, Group } from "./chapters.ts";
import { $, $$, esc, here, make } from "./html.ts";
import { FORMATS } from "./overview.ts";

/** The bar at the top, which also opens the chapters on a small screen. */
export function drawBar() {
  const bar =
    make(`<header class="pt-bar"><button type="button" class="pt-burger" aria-label="Chapters" aria-expanded="false">${icon("ph:list", 18)}</button>
<a class="pt-home" href="/pve-docs/index.html"><img src="/pwt/images/proxmox_logo.svg" alt="Proxmox"><span>Docs</span></a>
<a class="pt-open" href="/">Open Proxmox</a></header>`);
  const shade = make('<div class="pt-shade"></div>');
  const burger = bar.querySelector(".pt-burger");
  const { classList } = document.documentElement;
  const open = (on: boolean) => {
    classList.toggle("pt-drawer", on);
    burger?.setAttribute("aria-expanded", String(on));
  };
  burger?.addEventListener("click", () =>
    open(!classList.contains("pt-drawer"))
  );
  shade.addEventListener("click", () => open(false));
  addEventListener("keydown", ({ key }) => {
    if (key === "Escape") {
      open(false);
    }
  });
  document.body.prepend(bar, shade);
}

const link = (file: string, label: string, title = "") =>
  `<a href="/pve-docs/${esc(file)}"${title ? ` title="${esc(title)}"` : ""}${file === here() ? ' aria-current="page"' : ""}>${esc(label)}</a>`;

const fold = (title: string, open: boolean, links: string[]) =>
  `<details${open ? " open" : ""}><summary>${esc(title)}${icon("ph:caret-right", 14)}</summary>${links.join("")}</details>`;

const isHere = ({ file }: Chapter) => file === here();

/** The list of chapters on the left, scrolled to the current one. */
export function drawChapters(groups: Group[]) {
  const inside = groups.findIndex(({ pages }) => pages.some(isHere));
  const folds = groups.map(({ pages, title }, i) =>
    fold(
      title,
      i === Math.max(inside, 0),
      pages.map((page) => link(page.file, page.label, page.title))
    )
  );
  const formats = fold(
    "Other formats",
    here() === FORMATS[0].file,
    FORMATS.map(({ file, label }) => link(file, label))
  );
  const nav = make(
    `<nav class="pt-chapters" aria-label="Chapters">${link("index.html", "Overview")}${folds.join("")}${formats}</nav>`
  );
  const old = $(".pt-chapters");
  if (old) {
    old.replaceWith(nav);
  } else {
    $(".pt-bar")?.after(nav);
  }
  const current = nav.querySelector<HTMLElement>("[aria-current]");
  if (current && current.offsetTop > nav.clientHeight - 80) {
    nav.scrollTop = current.offsetTop - nav.clientHeight / 2;
  }
}

/** "version 9.3.1, Fri Dec  4 10:00:00 CET 2026" */
function facts() {
  const version = $("#revnumber")?.textContent?.match(/[\d.]+\d/)?.[0];
  const [, month, day, year] =
    $("#revdate")?.textContent?.match(/(\w{3}) +(\d+) .*(\d{4})/) ?? [];
  return [
    version && `Version ${version}`,
    year && `Updated ${month} ${day}, ${year}`,
  ];
}

/** Breadcrumbs above the title, and what the chapter is about below it. */
export function drawHeading(groups: Group[]) {
  const header = $("#header");
  const group = groups.find(({ pages }) => pages.some(isHere));
  const page = group?.pages.find(isHere);
  for (const old of $$("#header :is(.pt-crumbs,.pt-meta)")) {
    old.remove();
  }
  if (here() !== "index.html") {
    header?.prepend(
      make(
        `<nav class="pt-crumbs" aria-label="Breadcrumb"><a href="/pve-docs/index.html">Docs</a>${icon("ph:caret-right", 12)}<span>${esc(group?.title ?? "Other formats")}</span></nav>`
      )
    );
  }
  const texts = [page?.title, ...facts()].filter((text) => !!text) as string[];
  header
    ?.querySelector("h1")
    ?.after(
      make(
        `<p class="pt-meta">${texts.map((text) => `<span>${esc(text)}</span>`).join("")}</p>`
      )
    );
}

/** Links to the chapters before and after this one. */
export function drawPager(groups: Group[]) {
  const pages = groups.flatMap((group) => group.pages);
  const at = pages.findIndex(isHere);
  $(".pt-pager")?.remove();
  if (at === -1) {
    return;
  }
  const to = (page: Chapter | undefined, cls: string, label: string) =>
    page
      ? `<a class="${cls}" href="/pve-docs/${esc(page.file)}"><small>${label}</small><b>${esc(page.label)}</b></a>`
      : "";
  $("#footer")?.before(
    make(
      `<nav class="pt-pager" aria-label="More pages">${to(pages[at - 1], "back", "Previous")}${to(pages[at + 1], "next", "Next")}</nav>`
    )
  );
}
