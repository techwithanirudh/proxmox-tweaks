import paths from "virtual:icons";

export const q = <S extends string>(selector: S, root?: unknown) =>
  Ext.ComponentQuery.query(selector, root);
export const esc = (s: unknown): string => Ext.htmlEncode(String(s ?? ""));
/** Hover text in Proxmox's own tooltip. It reads the attribute as HTML, so the text is escaped twice. */
export const tip = (s: unknown) => (s ? `data-qtip="${esc(esc(s))}"` : "");
export const strip = (s: unknown): string =>
  Ext.htmlDecode(Ext.util.Format.stripTags(String(s ?? "")))
    .replaceAll(/\s+/g, " ")
    .trim();
export const on = (el: EventTarget, type: string, fn: (event: any) => void) =>
  el.addEventListener(type, fn);

export const icon = (name: string, size = 16, cls = "") =>
  `<svg class="pt-i ${cls}" width="${size}" height="${size}" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="${paths[name.slice(3)]}"/></svg>`;

export const dot = (status: string, label?: string) =>
  `<i class="pt-dot ${status}"${label ? ` role="img" aria-label="${esc(label)}" ${tip(label)}` : ""}></i>`;

export const block = (cls: string, html = "", cfg = {}): any =>
  Ext.create("Ext.Component", { cls, html, ...cfg });

export const whenRendered = (cmp: any, fn: () => void) =>
  cmp.rendered ? fn() : cmp.on("afterrender", fn, null, { single: true });

export const attempt = <T>(what: string, fn: () => T): T | undefined => {
  try {
    return fn();
  } catch (error) {
    console.warn(`[Proxmox Tweaks] ${what}`, error);
    (window.__errs ??= []).push(`${what}: ${(error as Error).stack}`);
  }
};
