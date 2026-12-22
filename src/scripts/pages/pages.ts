import { attempt, strip } from "../lib/dom.ts";
import { say, sentence } from "../lib/wording.ts";
import { mountLog } from "../log/log.ts";
import { title } from "../shell/sections.ts";
import { hasSummary, mountSummary } from "../summary/summary.ts";
import { pageBar } from "./bar.ts";
import { AFTER, BEFORE } from "./extras.ts";
import { dressParts } from "./parts.ts";

const dressed = new WeakSet<object>();
/** A plain panel, not the APT grid class, whose title cannot be null. */
type Grid = Ext.panel.Panel | undefined;

const isConsole = ({ xtype, itemId }: Ext.Component) =>
  /Console|xterm/i.test(xtype) ||
  /^(console|consolejs|jsconsole)$/.test(itemId);

function addBar(page: Ext.panel.Panel, name: string) {
  const repositories: Grid = page.down?.("proxmoxNodeAPTRepositoriesGrid");
  if (repositories) {
    repositories.header = false;
    repositories.title = null;
  }
  pageBar(repositories ?? page, name);
}

export function dressPage(panel: Ext.Component, page: Ext.panel.Panel) {
  if (dressed.has(page)) {
    return;
  }
  dressed.add(page);
  const type = panel.pveSelNode?.data.type || "root";
  page.addCls("pt-page");
  if (hasSummary(page)) {
    attempt("summary", () => mountSummary(page, type));
    return;
  }
  if (isConsole(page)) {
    page.addCls("pt-flush");
    return;
  }
  page.setMargin("0 24 24 24");
  page.addCls("pt-inset-page");
  const ours = title(type, page.itemId as string);
  const stock = strip(page.title);
  const plainLog = page.isXType("proxmoxLogView");
  if (plainLog || page.isXType("proxmoxJournalView")) {
    attempt("log", () => mountLog(page, ours ?? sentence(stock), plainLog));
    return;
  }
  for (const part of page.query("panel[title]")) {
    part.setTitle(sentence(strip(part.title)));
  }
  const name = say(ours ?? sentence(stock), stock);
  const hasParts = attempt("parts", () => dressParts(page, type, name));
  const hasBar = page.getDockedItems?.('toolbar[dock="top"]').length > 0;
  if (!hasParts || hasBar) {
    attempt("page", () => BEFORE[page.xtype]?.(page));
    attempt("page bar", () => addBar(page, name));
  }
  attempt("page", () => AFTER[page.xtype]?.(page));
}
