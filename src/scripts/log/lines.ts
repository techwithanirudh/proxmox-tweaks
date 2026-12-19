import { esc, tip } from "../lib/dom.ts";

/** One entry of the journal. `t` is in microseconds and `p` is the syslog priority. */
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

/** "Jan  5 10:00:00 pve sshd[12]: text" */
function textRow(text: string) {
  const [, time, who, message] =
    text.match(/^(\w{3} +\d+ [\d:]+) \S+ ([^:]+?): (.*)$/s) ?? [];
  return time
    ? row(
        time.replace(/ {2,}/, " 0"),
        who,
        message,
        /error|fail|critical|panic/i.test(message)
      )
    : line(text);
}

/** Draws the journal in columns. Older versions of Proxmox send lines of text, newer ones objects. */
export function drawRows(controller: any) {
  const stock = controller.processData;
  controller.processData = function (lines: (Entry | string)[]) {
    if (!lines.length || typeof lines[0] !== "object") {
      const texts = [...lines] as string[];
      const newend = texts.shift();
      const newstart = texts.pop();
      return {
        html: texts.map(textRow).join(""),
        newend,
        newstart,
        num: texts.length,
      };
    }
    const out = stock.call(this, lines);
    out.html = (lines as Entry[])
      .filter(
        ({ msg, ty }) =>
          ty === undefined || ty === "reboot" || msg !== undefined
      )
      .map(entryRow)
      .join("");
    return out;
  };
}
