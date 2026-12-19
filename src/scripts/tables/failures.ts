import { strip } from "../lib/dom.ts";
import { wrap } from "../lib/ext.ts";
import { say } from "../lib/wording.ts";
import { card } from "./empty.ts";
import { stopWaiting } from "./fit.ts";
import { tableOf } from "./state.ts";
import { capital } from "./values.ts";

const loaded = new WeakSet<object>();
/** Panels made taller to fit the card, with their own height. */
const grown = new WeakMap<object, number | null>();

const isPage = (cmp: any) =>
  cmp.isPanel && (cmp.hasCls("pt-page") || cmp.hasCls("pt-part"));

/** Some lists clear their mask before they ask, so a cleared mask alone does not mean they loaded. */
const hasContent = (cmp: any) => {
  const view = cmp.isTableView ? cmp : cmp.getView?.();
  return view?.getNodes ? view.getNodes().length > 0 : true;
};

export const failureCard = (message: unknown) =>
  card([
    "ph:warning",
    say("This didn’t load", gettext("Error")),
    capital(strip(message)),
  ]);

function shrink(cmp: any) {
  const height = grown.get(cmp);
  if (height !== undefined) {
    grown.delete(cmp);
    cmp.setHeight(height);
  }
}

/** Puts the card under the table's headings, and makes a low panel tall enough for it. */
function placeCard(cmp: any) {
  const el = cmp.el.dom;
  const top =
    cmp.body.dom.getBoundingClientRect().top -
    (cmp.headerCt?.getHeight() ?? 0) -
    el.getBoundingClientRect().top;
  el.style.setProperty("--pt-top", `${top}px`);
  if (!cmp.hasCls("pt-part") || cmp.flex) {
    return;
  }
  if (!grown.has(cmp)) {
    grown.set(cmp, cmp.height ?? null);
  }
  Ext.defer(() => {
    const shown = cmp.el?.dom.querySelector(":scope > .x-mask .pt-empty-card");
    if (shown && grown.has(cmp)) {
      cmp.setHeight(top + shown.offsetHeight);
    }
  }, 1);
}

/** Task history masks only its rows, with a message while it loads too. */
const gridOf = (cmp: any) =>
  cmp?.isTableView && cmp.ownerGrid && tableOf(cmp.ownerGrid).ours
    ? cmp.ownerGrid
    : undefined;

const hasFailed = (cmp: any, grid: any, message: unknown) =>
  typeof message === "string" &&
  !!message &&
  !grid?.getViewModel()?.get("loadingOlder") &&
  !(loaded.has(cmp) && hasContent(cmp));

/**
 * A page or list that never loaded shows why in a card. One that loaded before keeps what it has
 * under Proxmox's own box.
 */
export function installFailures() {
  wrap(Proxmox.Utils as any, "setErrorMask", (stock, cmp, message) => {
    // Proxmox's log pages pass their controller by mistake, so it never shows their errors.
    const page = cmp && !cmp.el && cmp.getView?.();
    if (page) {
      return page.ptFail?.(message);
    }
    const grid = gridOf(cmp);
    if (!(cmp?.el?.dom && (grid || tableOf(cmp).ours || isPage(cmp)))) {
      return stock(cmp, message);
    }
    const failed = hasFailed(cmp, grid, message);
    if (!message) {
      loaded.add(cmp);
    }
    cmp.toggleCls("pt-failed", failed);
    if (!failed) {
      shrink(cmp);
      return stock(cmp, message);
    }
    stopWaiting(grid ?? cmp);
    stock(cmp, failureCard(message));
    if (!grid) {
      placeCard(cmp);
    }
  });
}

type Loaded = (
  store: unknown,
  records: unknown[],
  ok: boolean,
  operation: any
) => void;

/** Without a storage to choose, the backups of a guest are never asked for. */
function followStorages(grid: any, onFailure: Loaded) {
  const storages = grid.down("pveStorageSelector")?.store;
  if (!storages) {
    return;
  }
  const onStorages: Loaded = (...args) => {
    const [, records, ok] = args;
    if (!ok) {
      onFailure(...args);
    } else if (!records.length) {
      const table = tableOf(grid);
      table.idle = true;
      table.refit?.();
    }
  };
  grid.mon(storages, "load", onStorages);
}

/** Many Proxmox tables never say that their list failed, so they look empty. */
export function reportFailures(grid: any) {
  const onLoad: Loaded = (_store, _records, ok, operation) => {
    if (ok) {
      if (grid.hasCls("pt-failed")) {
        Proxmox.Utils.setErrorMask(grid, false);
      }
      loaded.add(grid);
    } else if (!(loaded.has(grid) || grid.hasCls("pt-failed"))) {
      const reason = Proxmox.Utils.getResponseErrorMessage(
        operation.getError()
      );
      Proxmox.Utils.setErrorMask(grid, reason);
    }
  };
  const store = grid.getStore();
  grid.mon(store.rstore ?? store, "load", onLoad);

  if (grid.xtype === "pveBackupView") {
    followStorages(grid, onLoad);
  }
}
