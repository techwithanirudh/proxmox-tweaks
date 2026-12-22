import { bannerHtml, share, tiles, waitTiles } from "../lib/blocks.ts";
import { strip } from "../lib/dom.ts";
import { say } from "../lib/wording.ts";
import { count, reader } from "./page.ts";
import type { SummaryPage } from "./page.ts";

const ALMOST_FULL = 0.9;

export function storagePage(page: PVE.storage.Summary): SummaryPage {
  const store = page.down("pveStorageStatusView").rstore;
  const value = reader(store);
  const usage = say("Usage", gettext("Usage"));
  const type = say("Type", gettext("Type"));
  const content = say("Content", gettext("Content"));

  const overview = () => {
    const kinds = strip(PVE.Utils.format_content_types(value("content")))
      .split(/,\s*/)
      .filter(Boolean);
    return tiles([
      { label: usage, ...share(value("used"), value("total")) },
      {
        label: type,
        note: value("shared") ? "shared" : "not shared",
        value: strip(
          PVE.Utils.format_storage_type(value("type"), null, { data: {} })
        ),
      },
      {
        label: content,
        note: kinds.join(", "),
        value: count(kinds.length, "type", "types"),
      },
    ]);
  };

  const warning = () => {
    if (value("active") === 0) {
      return bannerHtml(
        "Not active",
        "Proxmox cannot reach this storage right now."
      );
    }
    if (value("used") / value("total") <= ALMOST_FULL) {
      return "";
    }
    return bannerHtml(
      "Almost full",
      /thin/.test(value("type"))
        ? "Guests can stop with write errors when a thin pool runs out of space."
        : "Backups, uploads and new disks fail when the storage runs out of space."
    );
  };

  return {
    acts: {},
    charts: page.query("proxmoxRRDChart"),
    parts: [overview, warning],
    ready: () => value("total") !== undefined,
    stores: [store],
    tall: true,
    wait: [() => waitTiles([usage, type, content], [usage])],
  };
}
