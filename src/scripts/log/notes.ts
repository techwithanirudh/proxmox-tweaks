import { strip, whenRendered } from "../lib/dom.ts";
import { clearSkeleton, logSkeleton } from "../lib/skeleton.ts";
import { say } from "../lib/wording.ts";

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

/** Calls back when a request of this page gets no answer. */
const onNoAnswer = (page: any, then: () => void) =>
  page.mon(
    Ext.Ajax,
    "requestexception",
    (_connection: unknown, _response: unknown, { url }: { url: unknown }) => {
      if (url === page.url || String(url).endsWith(page.url)) {
        then();
      }
    }
  );

/** Says what's up with a log of plain text: loading, empty, or why it failed. */
export function noteText(page: any, controller: any, content: any) {
  let filled = false;
  const { update } = content;
  const box = page.body.dom;
  const show = (note: string) => {
    box.dataset.note = note;
    clearSkeleton(box);
  };
  content.update = function (html: string) {
    const none = html === "no content" || (!html && controller.running);
    update.call(this, none ? "" : html);
    filled = !!html && !none;
    show(none ? nothing() : "");
    if (!(html || none)) {
      logSkeleton(box);
    }
  };
  onNoAnswer(page, () => {
    if (!filled) {
      show(late());
    }
  });
  page.ptFail = (message?: string) => {
    if (message && !filled && !box.dataset.note) {
      show(refused(message));
    }
  };
  logSkeleton(box);
}

/**
 * The same for the journal, which also has a live mode and a search. Returns a function that looks
 * again.
 */
export function noteRows(page: any, controller: any, rows: () => Element[]) {
  let failure = "";
  let answered = false;

  /** What to say instead of rows. Undefined while there is nothing to say yet. */
  const text = () => {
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
  };
  const note = () => {
    if (page.destroyed || !page.rendered) {
      return;
    }
    const box = page.body.dom;
    const now = text();
    box.dataset.note = now ?? "";
    if (now === undefined) {
      logSkeleton(box);
    } else {
      clearSkeleton(box);
    }
  };

  const { onFilterChange, updateView } = controller;
  controller.updateView = function (...args: unknown[]) {
    answered = !!controller.running;
    if (answered) {
      failure = "";
    }
    updateView.apply(this, args);
    note();
  };
  controller.onFilterChange = function (...args: unknown[]) {
    answered = false;
    onFilterChange.apply(this, args);
    note();
  };
  onNoAnswer(page, () => {
    failure = late();
    note();
  });
  page.ptFail = (message?: string) => {
    if (message && !failure) {
      failure = refused(message);
      note();
    }
  };
  whenRendered(page, note);
  return note;
}
