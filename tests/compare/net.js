({ start, tape }) => {
  const recorded = tape && Map.groupBy(tape, (entry) => entry.key);
  const log = (window.__tape = []);

  const RealDate = Date;
  const opened = performance.now();
  const now = () => Math.round(start + performance.now() - opened);
  window.Date = class Date extends RealDate {
    constructor(...args) {
      super(...(args.length ? args : [now()]));
    }
    static now() {
      return now();
    }
  };
  const rights = localStorage.getItem("ext-GuiCap");
  if (!rights) throw new Error("Sign in to the test server by hand once.");
  const kept = new Map([
    ["ext-GuiCap", rights],
    ["pt-update", JSON.stringify({ at: start, version: "0.0.0" })],
  ]);
  Object.defineProperty(window, "localStorage", {
    value: {
      clear: () => kept.clear(),
      getItem: (name) => kept.get(String(name)) ?? null,
      key: (i) => [...kept.keys()][i] ?? null,
      get length() {
        return kept.size;
      },
      removeItem: (name) => kept.delete(String(name)),
      setItem: (name, value) => kept.set(String(name), String(value)),
    },
  });

  // A poll would show something else on a slow run than on a fast one.
  if (recorded) {
    const { setInterval, setTimeout } = window;
    window.setTimeout = (work, ms, ...rest) =>
      ms >= 1000 ? 0 : setTimeout(work, ms, ...rest);
    window.setInterval = (work, ms, ...rest) =>
      ms >= 1000 ? 0 : setInterval(work, ms, ...rest);
    // Ext measures a dialog wrong by a pixel while it still zooms in.
    for (const type of ["animationstart", "transitionrun"])
      window.addEventListener(type, ({ target }) => {
        for (const animation of target.getAnimations({ subtree: true }))
          if (
            animation.timeline === document.timeline &&
            animation.effect.getComputedTiming().endTime !== Infinity
          )
            animation.finish();
      });
  }

  let seed = 1;
  Math.random = () => {
    seed = (seed * 16_807) % 2_147_483_647;
    return seed / 2_147_483_647;
  };
  // The secret in the code for a new authenticator.
  crypto.getRandomValues = (list) => list.map(() => Math.random() * 256);

  const api = (url) =>
    /\/api2\//.test(url) && !/access\/ticket|vncticket/.test(url);
  const keyOf = (method, url, body) =>
    `${method} ${url.replace(/[?&]_dc=\d+/, "").replace(/(since|until|lastentries)=\d+/g, "$1")} ${typeof body === "string" ? body.slice(0, 200) : ""}`;

  const { open, send, abort } = XMLHttpRequest.prototype;
  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    this.ptCall = { method: method.toUpperCase(), url: String(url) };
    return open.call(this, method, url, ...rest);
  };
  XMLHttpRequest.prototype.abort = function () {
    clearTimeout(this.ptTimer);
    return abort.call(this);
  };
  XMLHttpRequest.prototype.send = function (body) {
    const { method, url } = this.ptCall;
    if (!api(url)) return send.call(this, body);
    const key = keyOf(method, url, body);
    if (!recorded) {
      this.addEventListener("load", () =>
        log.push({ key, status: this.status, text: this.responseText })
      );
      return send.call(this, body);
    }
    const answer = recorded.get(key)?.[0];
    this.ptTimer = setTimeout(() => {
      const { status, text } = answer ?? { status: 595, text: "" };
      const value = (name, v) =>
        Object.defineProperty(this, name, { configurable: true, value: v });
      value("readyState", 4);
      value("status", status);
      value("statusText", status === 200 ? "OK" : "not recorded");
      value("responseText", text);
      value(
        "response",
        this.responseType === "json" ? JSON.parse(text || "null") : text
      );
      this.getAllResponseHeaders = () => "content-type: application/json\r\n";
      this.getResponseHeader = (name) =>
        /content-type/i.test(name) ? "application/json" : null;
      for (const type of ["readystatechange", "load", "loadend"])
        this.dispatchEvent(new ProgressEvent(type));
    }, 60); // clearly after Ext has moved the focus into a new window
  };
};
