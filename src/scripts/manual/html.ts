export const esc = (text: string) =>
  text.replaceAll(/[&<>"]/g, (c) => `&#${c.codePointAt(0)};`);

export const words = (el: Element) =>
  (el.textContent ?? "").replaceAll(/\s+/g, " ").trim();

export const here = () => location.pathname.split("/").pop() || "index.html";

export function make<E extends HTMLElement = HTMLElement>(html: string) {
  const template = document.createElement("template");
  template.innerHTML = html.trim();
  return template.content.firstElementChild as E;
}

export const $ = (selector: string) =>
  document.querySelector<HTMLElement>(selector);
export const $$ = (selector: string) => [
  ...document.querySelectorAll<HTMLElement>(selector),
];

export const parsed = () =>
  new Promise<void>((resolve) => {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => resolve(), {
        once: true,
      });
    } else {
      resolve();
    }
  });

export const reached = (selector: string) =>
  new Promise<void>((resolve) => {
    if ($(selector)) {
      resolve();
      return;
    }
    const observer = new MutationObserver(() => {
      if ($(selector)) {
        observer.disconnect();
        resolve();
      }
    });
    observer.observe(document, { childList: true, subtree: true });
  });
