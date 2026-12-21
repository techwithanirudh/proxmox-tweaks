import {
  facts,
  long,
  share,
  size,
  small,
  tiles,
  waitFacts,
  waitTiles,
} from "../lib/blocks.ts";
import { badge } from "../lib/cells.ts";
import { esc, strip } from "../lib/dom.ts";
import { say, sentence } from "../lib/wording.ts";
import { percent, reader } from "./page.ts";
import type { SummaryPage } from "./page.ts";

const FINE =
  /^\s*$|Getting Information|enabled and valid|production-ready Enterprise repository enabled$/i;

function repositoryNote(status: PVE.node.StatusView) {
  const text = strip(
    status.down("#repositoryStatus")?.el?.dom.textContent
  ).replace(/^.*?Repository Status\s*/i, "");
  if (FINE.test(text)) {
    return "";
  }
  const note = text
    .replace(/^[^A-Za-z]+/, "")
    .replace(/^.*?(Non production-ready)/i, "$1");
  return sentence(note)
    .replace(/ enabled.*$/, "")
    .replace(/[\d%!]+$/, "");
}

const kernel = (
  current: { release: string; sysname: string; version: string } | undefined,
  otherwise: string
) => {
  if (!current) {
    return esc(otherwise);
  }
  const { sysname, release, version } = current;
  const [, build] = version.match(/\((.*)\)/) ?? [];
  return `${esc(sysname)} ${esc(release)}${build ? ` (${esc(build)})` : ""}`;
};

const bootMode = (boot?: { mode: string; secureboot?: number }) =>
  boot
    ? `${boot.mode === "efi" ? "EFI" : "Legacy BIOS"}${boot.secureboot ? " (Secure Boot)" : ""}`
    : "";

export function nodePage(page: PVE.node.Summary): SummaryPage {
  const status = page.down("pveNodeStatus") ?? page.nodeStatus;
  const value = reader(status.rstore);
  const memory = say("Memory", gettext("Memory"));
  const disk = say("Root disk", gettext("Disk"));
  const details = say("Node details", gettext("Status"));

  const overview = () => {
    const used = value("memory");
    const swap = value("swap");
    const root = value("rootfs");
    return tiles([
      {
        label: "CPU",
        note: `of ${value("cpuinfo").cpus} CPUs`,
        ...percent(value("cpu")),
      },
      { label: memory, ...share(used.used, used.total) },
      ...(swap?.total
        ? [{ label: "Swap", ...share(swap.used, swap.total) }]
        : []),
      { label: disk, ...share(root.used, root.total) },
    ]);
  };

  const about = () => {
    const { cpus, model, sockets } = value("cpuinfo");
    const note = repositoryNote(status);
    return facts(
      details,
      [
        [
          "CPU(s)",
          `${cpus} x ${esc(model)} (${sockets} ${sockets === 1 ? "Socket" : "Sockets"})`,
        ],
        [say("Uptime", gettext("Uptime")), long(value("uptime"))],
        [
          say("Kernel version", gettext("Kernel Version")),
          kernel(value("current-kernel"), value("kversion")),
        ],
        [
          say("Load average", gettext("Load average")),
          esc([value("loadavg")].flat().join(", ")),
        ],
        [
          say("Manager version", gettext("Manager Version")),
          esc(value("pveversion")),
        ],
        [
          say("IO delay", gettext("IO delay")),
          `${(value("wait") * 100).toFixed(2)}%`,
        ],
        [say("Boot mode", gettext("Boot Mode")), bootMode(value("boot-info"))],
        ["KSM sharing", size(value("ksm")?.shared ?? 0)],
      ],
      true,
      `${note ? badge("warning", note) : ""}${small("versions", say("Package versions", gettext("Package versions")))}`
    );
  };

  return {
    acts: {
      versions: () => Proxmox.Utils.checked_command(() => page.showVersions()),
    },
    charts: page.query("proxmoxRRDChart"),
    parts: [overview, about],
    ready: () => value("memory"),
    stores: [status.rstore],
    timer: 2000,
    wait: [
      () => waitTiles(["CPU", memory, "Swap", disk]),
      () => waitFacts(details, 8, true),
    ],
  };
}
