import {
  card,
  facts,
  long,
  share,
  size,
  small,
  tiles,
  waitFacts,
  waitTiles,
} from "../lib/blocks.ts";
import { esc, icon, q, strip } from "../lib/dom.ts";
import { wrap } from "../lib/ext.ts";
import { say, sentence } from "../lib/wording.ts";
import { count, percent, reader } from "./page.ts";
import type { SummaryPage } from "./page.ts";

const capital = (text: string) =>
  text.replace(/^./, (letter) => letter.toUpperCase());

const idleCard = (name: string, template: boolean) => {
  const start = `<button type="button" class="pt-btn lg" data-act="start">${icon("ph:play", 14)}${esc(gettext("Start"))}</button>`;
  return `<div class="pt-empty-card">${icon(template ? "ph:stack" : "ph:power", 40)}<div><h2>${esc(name)} ${template ? "is a template" : "is stopped"}</h2><p>${template ? "Clone it to create a new guest." : "Start it to see usage and open the console."}</p></div>${template ? "" : start}</div>`;
};

/** Without the link-local ones, unless there are no others. */
function addresses(view: any) {
  const html = view?.down("#ipBox")?.el?.dom.innerHTML ?? "";
  const all = strip(html.replaceAll("<br>", ", "))
    .split(", ")
    .filter((ip) => /^[\da-f.:]+$/i.test(ip));
  const real = all.filter((ip) => !/^(fe80|::1)/i.test(ip));
  return (real.length ? real : all).join(", ");
}

function unprivileged(page: any) {
  const row = page.down("#unprivileged");
  const shown = row
    ?.getEl?.()
    ?.dom.querySelector(".right-aligned,[data-ref=textEl]");
  return strip(shown?.textContent ?? row?.data?.text);
}

const labels = () => ({
  bootDisk: say("Boot disk", gettext("Bootdisk size")),
  hostMemory: say("Host memory", gettext("Host memory usage")),
  memory: say("Memory", gettext("Memory")),
});

function usageTiles(value: (key: string) => any, node: string, vm: boolean) {
  const { bootDisk, hostMemory, memory } = labels();
  const host = PVE.data.ResourceStore.getById(`node/${node}`)?.data;
  const tile = (label: string, used: string, most: number, when = true) =>
    when ? [{ label, ...share(value(used) ?? 0, most) }] : [];
  return tiles([
    {
      label: "CPU",
      note: `of ${count(value("cpus"), "CPU", "CPUs")}`,
      ...percent(value("cpu")),
    },
    ...tile(memory, "mem", value("maxmem")),
    ...tile(
      hostMemory,
      "memhost",
      host?.maxmem || value("maxmem"),
      vm && value("memhost")
    ),
    ...tile("Swap", "swap", value("maxswap"), !vm && value("maxswap")),
    ...tile(bootDisk, "disk", value("maxdisk"), !vm),
  ]);
}

function notesCard(title: string, note: string) {
  const body = strip(note)
    ? `<div class="md">${note}</div>`
    : `<span class="pt-sub">${say("No notes yet.", "–")}</span>`;
  return card(
    "pt-notes",
    title,
    small("notes", say("Edit", gettext("Edit"))),
    body
  );
}

export function guestPage(page: any, type?: string): SummaryPage {
  const value = reader(page.statusStore);
  const { data } = page.pveSelNode;
  const vm = type === "qemu";
  const template = !!data.template;
  const ipView = page.down(vm ? "pveIPViewQEMU" : "pveIPViewLXC");
  const notes = page.down("#notesview");
  const { bootDisk, hostMemory, memory } = labels();
  const details = vm ? say("VM details", "VM") : say("Container details", "CT");
  const notesTitle = say("Notes", gettext("Notes"));

  let note = notes?.html ?? "";
  wrap(notes, "update", (stock, html, ...rest) => {
    stock(html, ...rest);
    note = typeof html === "string" ? html : "";
    page.ptDraw?.();
  });

  const running = () =>
    value("status") ? value("status") === "running" : Boolean(data.running);

  const idle = () => idleCard(value("name") ?? data.name, template);

  const rows = (): [string, string][] => {
    const ha = value("ha");
    const state = sentence([ha?.state, ha?.group].filter(Boolean).join(", "));
    const node: [string, string][] = [
      ["Node", esc(data.node)],
      [
        "HA state",
        ha?.managed ? esc(capital(state)) : say("None", gettext("none")),
      ],
    ];
    const disk: [string, string] = ["Boot disk", size(value("maxdisk"))];
    if (!running()) {
      return [
        ...node,
        ["CPU", count(value("cpus"), "core", "cores")],
        ["Memory", size(value("maxmem"))],
        disk,
      ];
    }
    const system = page.down("pveGuestStatusView")?.ostype ?? "";
    const container: [string, string][] = [
      ["Unprivileged", esc(unprivileged(page))],
      ["OS type", esc(capital(system))],
    ];
    return [
      ["Uptime", long(value("uptime"))],
      ...node,
      ...(vm ? [disk] : container),
      ["IP address", esc(addresses(ipView))],
    ];
  };

  const about = () => {
    const more = ipView?.down("#moreBtn");
    const all =
      running() && more && !more.hidden
        ? small("ips", say("All addresses", gettext("More")))
        : "";
    return `<div class="pt-split">${facts(details, rows(), false, all)}${notesCard(notesTitle, note)}</div>`;
  };

  const waitingRows = () => {
    if (!running()) {
      return 5;
    }
    return vm ? 4 : 6;
  };

  return {
    acts: {
      ips: () => ipView.down("#moreBtn").fireHandler(),
      notes: () => notes.run_editor(),
      start: () =>
        q("button", page.up("pvePanelConfig") ?? page.ownerCt)
          .find((button) => button.text === gettext("Start"))
          ?.fireHandler(),
    },
    charts: page.query("proxmoxRRDChart"),
    chartsOn: running,
    parts: [
      () => (running() ? usageTiles(value, data.node, vm) : idle()),
      about,
    ],
    ready: () => value("status"),
    stores: [page.statusStore],
    timer: 3000,
    wait: [
      () =>
        running()
          ? waitTiles(["CPU", memory, vm ? hostMemory : bootDisk])
          : idle(),
      () =>
        `<div class="pt-split">${waitFacts(details, waitingRows())}${card("pt-notes", notesTitle, "", "")}</div>`,
    ],
  };
}
