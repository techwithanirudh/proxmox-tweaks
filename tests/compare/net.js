// Runs before Proxmox. Records every API answer, or plays recorded ones back on the recorded clock,
// so that two builds see exactly the same server.
({ start, tape }) => {
  const recorded = tape && Map.groupBy(tape, (entry) => entry.key);
  const played = new Map();
  const log = (window.__tape = []);
  window.__missed = [];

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
  // Each tab keeps its own settings, so tabs running side by side do not change each other.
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

  let seed = 1;
  Math.random = () => {
    seed = (seed * 16_807) % 2_147_483_647;
    return seed / 2_147_483_647;
  };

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
    const answers = recorded.get(key) ?? [];
    const turn = played.get(key) ?? 0;
    played.set(key, turn + 1);
    const answer = answers[Math.min(turn, answers.length - 1)];
    if (!answer) window.__missed.push(key);
    this.ptTimer = setTimeout(() => {
      const { status, text } = answer ?? { status: 595, text: "" };
      const value = (name, v) =>
        Object.defineProperty(this, name, { configurable: true, value: v });
      value("readyState", 4);
      value("status", status);
      value("statusText", status === 200 ? "OK" : "not recorded");
      value("responseText", text);
      value("response", this.responseType === "json" ? JSON.parse(text) : text);
      this.getAllResponseHeaders = () => "content-type: application/json\r\n";
      this.getResponseHeader = (name) =>
        /content-type/i.test(name) ? "application/json" : null;
      for (const type of ["readystatechange", "load", "loadend"])
        this.dispatchEvent(new ProgressEvent(type));
    }, 15);
  };
};
