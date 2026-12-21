import {
  card,
  facts,
  heading,
  share,
  table,
  tiles,
  waitFacts,
  waitTiles,
} from "../lib/blocks.ts";
import { badge, meter, num, state, sub } from "../lib/cells.ts";
import { esc, strip, tip } from "../lib/dom.ts";
import { say, sentence } from "../lib/wording.ts";
import { capital } from "../tables/values.ts";
import type { SummaryPage } from "./page.ts";

const WINDOW = 5 * 60e3;
const DOT: Record<string, string> = {
  HEALTH_ERR: "error",
  HEALTH_OK: "on",
  HEALTH_OLD: "warn",
  HEALTH_UPGRADE: "warn",
  HEALTH_WARN: "warn",
};
const HEALTH: Record<string, string> = {
  HEALTH_ERR: "Error",
  HEALTH_OK: "Healthy",
  HEALTH_WARN: "Warning",
};
const PG_DOT: Record<string, string> = {
  critical: "error",
  good: "on",
  "pve-ceph-status-busy": "busy",
  warning: "warn",
};
const COLUMNS: [title: string, width: number][] = [
  ["Service", 150],
  ["Name", 150],
  ["Host", 150],
  ["Status", 0],
  ["Version", 110],
  ["Address", 300],
];

interface Check {
  canMute?: boolean;
  cephxHelpLabel?: string;
  cephxHelpLink?: string;
  cephxMigration?: boolean;
  detail: string;
  id: string;
  muteLabel?: string;
  muteValue?: string;
  muted?: boolean;
  noDetails?: boolean;
  severity: string;
  summary: string;
}
interface Service {
  addr: string;
  health: string;
  host: string;
  messages: string[];
  statuses: string[];
  title: string;
  version: string;
}
type Services = Record<string, Service> | undefined;
type Osds = { id: number }[];
type Rows = Ext.data.Model[];
type AllServices = Record<"mds" | "mgr" | "mon", Services>;
interface Group {
  cls: string;
  count: number;
  text: string;
}

const urgency = ({ muted, severity }: Check) =>
  muted ? 2 : Number(severity !== "HEALTH_ERR");

const split = (...columns: string[]) =>
  `<div class="pt-split even">${columns.join("")}</div>`;

function checkHtml(check: Check, open: boolean) {
  const canMute = check.canMute && typeof cephHealthMuteAction === "function";
  const mute = canMute
    ? `<button type="button" class="pt-btn ghost sm" data-act="mute" data-code="${esc(check.id)}" data-mute="${check.muteValue}">${esc(check.muteLabel)}</button>`
    : "";
  const details = check.noDetails
    ? ""
    : `<button type="button" class="pt-btn ghost sm" data-act="details" data-id="${esc(check.id)}" aria-expanded="${open}">${say(open ? "Hide details" : "Details", gettext("Detail"))}</button>`;
  const muted = check.muted
    ? badge("secondary", say("Muted", gettext("Mute")))
    : "";
  const help = check.cephxMigration
    ? `<a target="_blank" rel="noopener noreferrer" href="${esc(check.cephxHelpLink)}">${esc(check.cephxHelpLabel)}</a>`
    : "";
  const status = check.muted ? "" : (DOT[check.severity] ?? "");
  return `<div class="check"><div>${state(status, capital(check.summary))}${muted}<span class="act">${details}${mute}</span></div>${open ? `<pre>${esc(check.detail)}</pre>${help}` : ""}</div>`;
}

function serviceRow(kind: string, service: Service) {
  const trouble = strip(service.messages.join(" "));
  const role = strip(
    service.statuses.find((s: string) => /<b>|standby/.test(s)) ?? ""
  )
    .replace(/^[^:]*: /, "")
    .replace(/^rank: (\S+); (?:up:)?(.*)$/, "$2, rank $1");
  const quorum = service.health === "HEALTH_OK" ? "In quorum" : "Not in quorum";
  const status =
    trouble ||
    capital(role) ||
    (kind === "Monitor" ? quorum : "Not responding");
  const address = strip(service.addr);
  return {
    cells: [
      esc(kind),
      `<span class="pt-strong">${esc(strip(service.title))}</span>`,
      sub(service.host),
      `<span ${tip(status)}>${state(DOT[service.health] ?? "", status)}</span>`,
      num(service.version),
      `<span ${tip(address)}>${num(address)}</span>`,
    ],
  };
}

function recentLoad(page: PVE.node.CephStatus) {
  const points: Ext.data.Store = Ext.create("Ext.data.Store", {
    fields: ["time", "reads", "writes", "readiops", "writeiops"],
  });
  page.mon(page.store, "load", (_: unknown, records: Rows, ok: boolean) => {
    const groups = ok && records[0]?.data.pgmap;
    if (!groups) {
      return;
    }
    const time = Date.now();
    points.add({
      readiops: groups.read_op_per_sec || 0,
      reads: groups.read_bytes_sec || 0,
      time,
      writeiops: groups.write_op_per_sec || 0,
      writes: groups.write_bytes_sec || 0,
    });
    points.remove(
      points.queryBy(({ data }) => data.time < time - WINDOW).getRange()
    );
  });
  page.on("destroy", () => points.destroy());
  const chart = (title: string, unit: string, fields: [string, string]) => ({
    fieldTitles: ["Reads", "Writes"],
    fields,
    getStore: () => points,
    title,
    unit,
  });
  return [
    chart("Throughput", "bytespersecond", ["reads", "writes"]),
    chart("Operations", "", ["readiops", "writeiops"]),
  ];
}

const osdFacts = (
  osd: Record<string, number> & Record<"ghostOSD" | "oldOSD", Osds>
) => {
  const names = (list: Osds) => list.map(({ id }) => `osd.${id}`).join(", ");
  const bad = (count: number) => (count ? state("error", count) : num(0));
  const listed = (list: Osds) =>
    list.length ? state("warn", names(list)) : "";
  return facts("OSDs", [
    ["Up and in", num(osd.upin)],
    ["Up and out", num(osd.upout)],
    ["Down and in", bad(osd.downin)],
    ["Down and out", bad(osd.downout)],
    ["Older version", listed(osd.oldOSD)],
    ["No metadata", listed(osd.ghostOSD)],
  ]);
};

const groupFacts = (
  states: { cls: string; count: number; state_name: string }[]
) =>
  facts(
    "Placement groups",
    states.map(({ state_name, cls, count }) => [
      capital(sentence(state_name.replaceAll(/[+_]/g, " "))),
      state(PG_DOT[cls] ?? "", count),
    ])
  );

function recoveryTile(page: PVE.node.CephStatus) {
  if (page.down("#recovery").hidden) {
    return "";
  }
  const bar = page.down("#recoveryprogress");
  const text = bar.el?.dom.querySelector(".x-progress-text")?.textContent;
  const left = text?.match(/\((.*)\)/)?.[1].replace(" - ", ", ");
  const percent = bar.value * 100;
  return `<section class="pt-tile"><p>${esc(say("Recovery", gettext("Recovery")))}</p><p class="v"><b>${percent.toFixed(2)}%</b>${left ? `<span>${esc(left)}</span>` : ""}</p>${meter(percent, "calm")}</section>`;
}

function serviceTable({ mds, mgr, mon }: AllServices) {
  const kinds: [string, Services][] = [
    ["Monitor", mon],
    ["Manager", mgr],
    ["Metadata server", mds],
  ];
  const rows = kinds.flatMap(([kind, all]) =>
    Object.values(all ?? {}).map((service) => serviceRow(kind, service))
  );
  return rows.length
    ? table(say("Services", gettext("Services")), COLUMNS, rows)
    : "";
}

export function cephPage(page: PVE.node.CephStatus): SummaryPage {
  const opened = new Set<string>();
  const detail = page.down("#statusdetail");
  const services = page.down("#services");
  const warnings = page.down("#warnings").getStore().rstore;
  const osds = () => detail.getComponent("osds").data;

  const overview = () => {
    const { health, pgmap } = page.status;
    const osd = osds();
    const version = strip(page.down("#versioninfo").getValue());
    const unclean = detail.statecategories
      .filter((group: Group) => group.count && group.cls !== "good")
      .slice(-2)
      .toReversed()
      .map(({ count, text }: Group) => `${count} ${text.toLowerCase()}`);
    return tiles([
      {
        label: "Health",
        note: version && `Ceph ${version}`,
        value: HEALTH[health.status] ?? health.status,
      },
      {
        label: say("Usage", gettext("Usage")),
        ...share(pgmap.bytes_used, pgmap.bytes_total),
      },
      {
        label: "OSDs",
        note: `of ${osd.total}, ${osd.upin + osd.downin} in`,
        value: `${osd.upin + osd.upout} up`,
      },
      {
        label: "Placement groups",
        note: unclean.join(", ") || "all clean",
        value: String(pgmap.num_pgs ?? 0),
      },
    ]);
  };

  const checks = () => {
    const rows = warnings
      .getRange()
      .map(({ data }: Ext.data.Model) => data)
      .sort((a: Check, b: Check) => urgency(a) - urgency(b));
    return rows.length
      ? card(
          "pt-checks",
          say("Warnings", gettext("Warnings")),
          "",
          rows.map((d: Check) => checkHtml(d, opened.has(d.id))).join("")
        )
      : "";
  };

  return {
    acts: {
      details: ({ dataset: { id = "" } }: HTMLElement) => {
        if (!opened.delete(id)) {
          opened.add(id);
        }
        page.ptDraw();
      },
      mute: (button: HTMLElement) => cephHealthMuteAction(button),
    },
    bar: heading(say("Last 5 minutes", gettext("Performance"))),
    charts: recentLoad(page),
    parts: [
      overview,
      checks,
      () => recoveryTile(page),
      () =>
        split(
          osdFacts(osds()),
          groupFacts(detail.getComponent("pgs").data.states)
        ),
      () => serviceTable(services),
    ],
    ready: () => page.status?.health,
    stores: [page.store, page.metadatastore],
    wait: [
      () =>
        waitTiles(["Health", "Usage", "OSDs", "Placement groups"], ["Usage"]),
      () => "",
      () => "",
      () => split(waitFacts("OSDs", 4), waitFacts("Placement groups", 4)),
    ],
  };
}
