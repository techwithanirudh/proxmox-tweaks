import { wrap } from "./ext.ts";

const open = new Set<{ at: number }>();
const watching = new Set<() => void>();

/** Whether a request that started around `since` is still open. */
export const asking = (since: number) =>
  performance.now() - since < 60 ||
  [...open].some((r) => r.at >= since - 50 && r.at <= since + 1200);

export const whenAnswered = (page: any, fn: () => void) => {
  watching.add(fn);
  page.on("destroy", () => watching.delete(fn));
};

const waits = (text: string) =>
  /^x-mask-loading$/.test(text) ||
  /^(Loading|Please wait)/.test(text) ||
  text === gettext("Loading...") ||
  text === gettext("Please wait...");

// The classes are here because a :has() that looks for the mask makes the browser restyle every
// cell on each layout.
const mark = (mask: Element | undefined, text: string) => {
  if (!mask) {
    return;
  }
  mask.classList.add("pt-load");
  mask.classList.toggle("pt-bare", !text || waits(text));
  mask.parentElement?.classList.add("pt-masked");
};

/** One table can have two masks, so hiding one must not end the other. */
const settle = (box: Element | null | undefined) =>
  box?.classList.toggle(
    "pt-masked",
    ([...box.children] as HTMLElement[]).some(
      (el) => el.classList.contains("pt-load") && el.style.display !== "none"
    )
  );

function watchRequests() {
  const requests = new WeakMap();
  const done = (_: unknown, __: unknown, options: object) =>
    setTimeout(() => {
      open.delete(requests.get(options));
      for (const fn of watching) {
        fn();
      }
    }, 0); // after Proxmox has used the answer
  Ext.Ajax.on({
    beforerequest: (_: unknown, options: object) => {
      const request = { at: performance.now() };
      requests.set(options, request);
      open.add(request);
      setTimeout(() => open.delete(request), 10_000);
    },
    requestcomplete: done,
    requestexception: done,
  });
}

function markMasks() {
  wrap(Ext.LoadMask, "show", function (stock, ...args) {
    const out = stock(...args);
    mark(this.el?.dom, this.msg ?? "");
    return out;
  });
  for (const name of ["hide", "onDestroy"] as const) {
    wrap(Ext.LoadMask, name, function (stock, ...args) {
      const parent = this.el?.dom?.parentElement;
      const out = stock(...args);
      settle(parent);
      return out;
    });
  }
  wrap(Ext.dom.Element, "unmask", function (stock, ...args) {
    const out = stock(...args);
    settle(this.dom);
    return out;
  });
  wrap(Ext.dom.Element, "mask", function (stock, msg, cls, ...rest) {
    const out = stock(msg, cls, ...rest);
    if (
      typeof msg === "string" &&
      (waits(msg) || [cls ?? []].flat().some(waits))
    ) {
      mark(
        [...this.dom.children].findLast((el) =>
          el.classList.contains("x-mask")
        ),
        msg
      );
    }
    return out;
  });
}

export function installLoading() {
  watchRequests();
  markMasks();
}
