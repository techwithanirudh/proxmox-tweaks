import { icon } from "../lib/dom.ts";
import type { Chapter, Group } from "./chapters.ts";
import { $, esc, make } from "./html.ts";

/** An icon and a line about each chapter of the guide. */
const ABOUT: Record<string, [icon: string, about: string]> = {
  "chapter-ha-manager": [
    "ph:heartbeat",
    "Restart guests when their node fails",
  ],
  "chapter-notifications": [
    "ph:bell",
    "Where alerts go and which ones you get",
  ],
  "chapter-pct": ["ph:cube", "Create and run Linux containers"],
  "chapter-pmxcfs": ["ph:files", "The shared file system behind /etc/pve"],
  "chapter-pve-bibliography": ["ph:books", "Books for further reading"],
  "chapter-pve-faq": ["ph:question", "Short answers to common questions"],
  "chapter-pve-firewall": [
    "ph:shield",
    "Rules for the datacenter, nodes and guests",
  ],
  "chapter-pve-gui": ["ph:layout", "Find your way around the web interface"],
  "chapter-pve-installation": [
    "ph:download-simple",
    "Requirements, boot media and the installer",
  ],
  "chapter-pve-intro": [
    "ph:book-open",
    "What it does and how it fits together",
  ],
  "chapter-pveceph": [
    "ph:circles-three",
    "Run distributed storage on your own nodes",
  ],
  "chapter-pvecm": ["ph:graph", "Join several nodes into one cluster"],
  "chapter-pvesdn": [
    "ph:tree-structure",
    "Zones, VNets and subnets for guests",
  ],
  "chapter-pvesh": ["ph:terminal-window", "Call the API from the command line"],
  "chapter-pvesm": ["ph:database", "Storage types and how to set them up"],
  "chapter-pvesr": ["ph:copy", "Keep copies of guest disks on another node"],
  "chapter-pveum": ["ph:users", "Users, roles, tokens and login realms"],
  "chapter-qm": ["ph:desktop", "Create, configure and migrate VMs"],
  "chapter-sysadmin": ["ph:hard-drives", "Updates, networking, disks and ZFS"],
  "chapter-vzdump": ["ph:archive", "Back guests up and restore them"],
};
/** The whole guide in one file. */
export const FORMATS: { file: string; glyph: string; label: string }[] = [
  {
    file: "pve-admin-guide.html",
    glyph: "ph:file-text",
    label: "Complete guide on one page",
  },
  { file: "pve-admin-guide.pdf", glyph: "ph:file-pdf", label: "PDF" },
  {
    file: "pve-admin-guide.epub",
    glyph: "ph:book-open",
    label: "E-book (EPUB)",
  },
  { file: "api-viewer/index.html", glyph: "ph:code", label: "API viewer" },
];

const card = (file: string, glyph: string, label: string, about = "") =>
  `<a href="/pve-docs/${esc(file)}">${icon(glyph, 20)}<b>${esc(label)}</b>${about ? `<span>${about}</span>` : ""}</a>`;

function chapterCard({ file, label }: Chapter) {
  const [glyph, about] = ABOUT[file.replace(/\.html$/, "")] ?? [
    "ph:book-open",
    "",
  ];
  return card(file, glyph, label, about);
}

function list({ pages, title }: Group) {
  const rows = pages.map(
    (page) =>
      `<a href="/pve-docs/${esc(page.file)}"><code>${esc(page.label)}</code><span>${esc(page.title)}</span></a>`
  );
  return `<section><h3>${esc(title)}</h3><div class="pt-list">${rows.join("")}</div></section>`;
}

/** The first page of the manual: cards for the chapters and lists for the reference. */
export function drawOverview([guide, commands, ...rest]: Group[]) {
  const formats = FORMATS.map(({ file, glyph, label }) =>
    card(file, glyph, label)
  );
  $(".pt-overview")?.remove();
  $("#content")?.after(
    make(`<main class="pt-overview"><h2>Guide</h2><div class="pt-cards">${guide.pages.map(chapterCard).join("")}</div>
<h2>Reference</h2><div class="pt-lists">${commands ? list(commands) : ""}<div>${rest.map(list).join("")}</div></div>
<h2>Other formats</h2><div class="pt-cards small">${formats.join("")}</div></main>`)
  );
}
