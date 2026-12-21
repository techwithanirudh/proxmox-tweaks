import { strip, whenRendered } from "../lib/dom.ts";
import { clearSkeleton, logSkeleton } from "../lib/skeleton.ts";
import { say } from "../lib/wording.ts";

type LogView = Proxmox.panel.Log;
type LogController = Proxmox.panel.LogController;

const late = () =>
  say(
    "Proxmox didn’t answer in time. Trying again…",
    gettext("Connection error")
  );
const nothing = () => say("Nothing logged", gettext("No Data available"));
const refused = (message: string) =>
  say(
    `This didn’t load. ${strip(message)}`,
    `${gettext("Error")}: ${strip(message)}`
  );

const onNoAnswer = (page: LogView, then: () => void) =>
  page.mon(
    Ext.Ajax,
    "requestexception",
    (_connection: unknown, _response: unknown, { url }: { url: unknown }) => {
      if (url === page.url || String(url).endsWith(page.url)) {
        then();
      }
    }
  );

function noter(page: LogView, text: (failure: string) => string | undefined) {
  let failure = "";
  const note = () => {
    if (page.destroyed || !page.rendered) {
      return;
    }
    const box = page.body.dom;
    const now = text(failure);
    box.dataset.note = now ?? "";
    if (now === undefined) {
      logSkeleton(box);
    } else {
      clearSkeleton(box);
    }
  };
  const fail = (message: string) => {
    failure = message;
    note();
  };
  onNoAnswer(page, () => fail(late()));
  page.ptFail = (message?: string) => {
    if (message && !failure) {
      fail(refused(message));
    }
  };
  whenRendered(page, note);
  return { fail, note };
}

export function noteText(
  page: LogView,
  controller: LogController,
  content: Ext.Component
) {
  let filled = false;
  let none = false;
  const { fail } = noter(page, (failure) =>
    filled ? "" : failure || (none ? nothing() : undefined)
  );
  const { update } = content;
  content.update = function (html: string) {
    none = html === "no content" || (!html && controller.running);
    filled = !!html && !none;
    update.call(this, filled ? html : "");
    fail("");
  };
}

export function noteRows(
  page: LogView,
  controller: LogController,
  rows: () => Element[]
) {
  let answered = false;
  const { fail, note } = noter(page, (failure) => {
    const found = rows();
    if (found.length) {
      const hidden = found.every((row) => (row as HTMLElement).hidden);
      return page.ptFind && hidden
        ? say("No lines match", gettext("No matches found"))
        : "";
    }
    if (failure) {
      return failure;
    }
    if (page.getViewModel().get("livemode") || controller.running) {
      return answered ? nothing() : undefined;
    }
    return say(
      "Choose the dates, then press Update",
      gettext("Select Timespan")
    );
  });

  const { onFilterChange, updateView } = controller;
  controller.updateView = function (...args: unknown[]) {
    answered = !!controller.running;
    updateView.apply(this, args);
    if (answered) {
      fail("");
    } else {
      note();
    }
  };
  controller.onFilterChange = function (...args: unknown[]) {
    answered = false;
    onFilterChange.apply(this, args);
    note();
  };
  return note;
}
