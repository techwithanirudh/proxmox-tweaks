import { esc, tip } from "../lib/dom.ts";
import { wrap } from "../lib/ext.ts";

interface Entry {
  id?: string;
  msg?: string;
  p?: number;
  pid?: number;
  t?: number;
  ty?: string;
}

const ERROR = 3;
const INFO = 6;

const line = (text: string) =>
  `<div class="row only"><span>${esc(text)}</span></div>`;

const row = (time: string, who: string, text: string, bad: boolean) =>
  `<div class="row${bad ? " bad" : ""}"><span>${esc(time)}</span><span ${tip(who)}>${esc(who)}</span><span>${esc(text)}</span></div>`;

const date = (entry: Entry) =>
  Ext.Date.format(new Date((entry.t ?? 0) / 1000), "M d H:i:s");

function entryRow(entry: Entry) {
  if (entry.ty === "reboot") {
    return line(`${entry.t ? `${date(entry)} ` : ""}Reboot`);
  }
  const pid = entry.pid === undefined ? "" : `[${entry.pid}]`;
  return row(
    date(entry),
    `${entry.id ?? ""}${pid}`,
    entry.msg ?? "",
    (entry.p ?? INFO) <= ERROR
  );
}

/** Keep Proxmox's own reading of the answer, and draw its lines our way. */
export const drawRows = (controller: any) =>
  wrap(controller, "processData", (stock, lines: Entry[]) => ({
    ...stock(lines),
    html: lines
      .filter(
        ({ msg, ty }) =>
          ty === undefined || ty === "reboot" || msg !== undefined
      )
      .map(entryRow)
      .join(""),
  }));
