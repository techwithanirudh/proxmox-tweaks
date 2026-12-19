import { dot, esc, icon, whenRendered } from "../lib/dom.ts";
import { onCreate, wrap } from "../lib/ext.ts";
import { isGuest, resourceIcon, resourceName } from "../lib/resources.ts";
import { say } from "../lib/wording.ts";

const ROW = 33;
const MOST = 12;
const PADDING = 12;
const KIND: Record<string, [ours: string, stock: string]> = {
  lxc: ["Container", "LXC Container"],
  network: ["Network", "Network"],
  node: ["Node", "Node"],
  pool: ["Pool", "Pool"],
  qemu: ["VM", "Virtual Machine"],
  sdn: ["Network", "Network"],
  storage: ["Storage", "Storage"],
};
const STATUS: Record<string, string> = {
  offline: "error",
  online: "on",
  paused: "warn",
  running: "on",
  stopped: "off",
  suspended: "warn",
};

/** One result: its name, its number and node, its tags, then its kind. */
function hit(_: unknown, __: unknown, { data }: any) {
  const [ours, stock] = KIND[data.type] ?? [data.type, ""];
  const onNode = isGuest(data) || data.type === "node";
  const where =
    PVE.data.ResourceStore.getNodes().length > 1 &&
    data.type !== "node" &&
    data.node;
  const meta = [isGuest(data) && data.name ? data.vmid : "", where]
    .filter(Boolean)
    .join(" on ");
  const tags = PVE.Utils.renderTags(data.tags, PVE.UIOptions.tagOverrides);
  const status = onNode
    ? dot(STATUS[data.status] ?? "off", data.status)
    : "<i></i>";
  return `<span class="pt-hit">${icon(resourceIcon(data))}<b>${esc(resourceName(data, data.text))}</b>${meta ? `<span class="meta">${esc(meta)}</span>` : ""}${tags ?? ""}<span class="end">${esc(say(ours, gettext(stock)))}${status}</span></span>`;
}

function fitToResults(grid: any) {
  const fit = () => {
    const rows = Math.max(grid.store.getCount(), 1) * ROW;
    const room = Ext.getBody().getHeight() - 180;
    const height = Math.min(rows, room, MOST * ROW) + PADDING;
    if (
      grid.rendered &&
      !grid.store.isLoading() &&
      Math.abs(grid.getHeight() - height) > 1
    ) {
      grid.setHeight(height);
    }
  };
  whenRendered(grid, () => grid.getView().on("refresh", fit));
  grid.store.on({ buffer: 5, datachanged: fit, load: fit });
}

export function installSearch() {
  onCreate(PVE.form.GlobalSearchField, {
    after(field) {
      wrap(field.grid, "showBy", (stock, target, position) =>
        stock(target, position, [0, 4])
      );
      wrap(field, "loadValues", function (stock, ...args) {
        const { store } = this.grid;
        const known = PVE.data.ResourceStore;
        // The list would stay empty until Proxmox answers, and we already know most of it.
        if (!store.getDataSource().getCount() && known.getCount()) {
          store.setData(known.getRange().map(({ data }: any) => ({ ...data })));
          this.grid.getSelectionModel().select(0);
        }
        return stock(...args);
      });
      fitToResults(field.grid);
    },
    before(field) {
      field.grid = {
        ...field.grid,
        cls: "pt-search",
        columns: [{ dataIndex: "text", flex: 1, renderer: hit }],
        emptyText: say("No matches", field.grid.emptyText),
        height: ROW * 3 + PADDING,
        hideHeaders: true,
        padding: PADDING / 2,
        scrollable: "y",
        userCls: "proxmox-tags-circle",
        viewConfig: { loadMask: false },
        width: 400,
      };
    },
  });
}
