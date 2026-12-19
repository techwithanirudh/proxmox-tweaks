import { $$, here, parsed, words } from "./html.ts";

export interface Chapter {
  file: string;
  label: string;
  title: string;
}
export interface Group {
  title: string;
  pages: Chapter[];
}

const KEY = "pt-manual";
const GROUPS = ["Guide", "Commands", "Services", "Configuration files"];

/** The manual's first page has a table of chapters for each group. */
const readIndex = (tables: Element[]): Group[] =>
  tables.slice(0, GROUPS.length).map((table, i) => ({
    pages: [...table.querySelectorAll("tbody tr")].flatMap((row) => {
      const [first, second] = row.children;
      const link = first?.querySelector("a") ?? row.querySelector("a");
      return link
        ? {
            file: link.getAttribute("href") ?? "",
            label: words(link).replaceAll(/^\d+\. |\(\d\)$/g, ""),
            title: second ? words(second) : "",
          }
        : [];
    }),
    title: GROUPS[i],
  }));

const TABLES = "#content table.tableblock";

async function fetchIndex() {
  const answer = await fetch("/pve-docs/index.html");
  if (!answer.ok) {
    return;
  }
  const page = new DOMParser().parseFromString(
    await answer.text(),
    "text/html"
  );
  return readIndex([...page.querySelectorAll(TABLES)]);
}

async function currentIndex() {
  if (here() !== "index.html") {
    return fetchIndex();
  }
  await parsed();
  return readIndex($$(TABLES));
}

function remembered(): Group[] | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null");
  } catch {
    return null;
  }
}

/** Draws the chapters we know from last time, and again if the list has changed. */
export async function withChapters(draw: (groups: Group[]) => Promise<void>) {
  const old = remembered();
  const first = old && draw(old);
  const groups = await currentIndex();
  const now = JSON.stringify(groups);
  if (groups?.length && now !== JSON.stringify(old)) {
    localStorage.setItem(KEY, now);
    await first;
    await draw(groups);
  }
  await first;
}
