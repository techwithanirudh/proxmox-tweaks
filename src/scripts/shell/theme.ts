const system = matchMedia("(prefers-color-scheme: dark)");
const PICKED: Record<string, string> = {
  crisp: "light",
  "proxmox-dark": "dark",
};

const mode = () => {
  const [, picked = ""] = document.cookie.match(/PVEThemeCookie=([^;]*)/) ?? [];
  return (
    window.__ptMode || (PICKED[picked] ?? (system.matches ? "dark" : "light"))
  );
};

const dropStockDark = () => {
  for (const link of document.querySelectorAll<HTMLLinkElement>(
    "link[href*='theme-proxmox-dark']"
  )) {
    link.media = "not all";
  }
};

export function applyTheme() {
  const html = document.documentElement;
  const set = () => {
    html.dataset.mode = mode();
  };
  set();
  system.addEventListener("change", set);
  dropStockDark();
  new MutationObserver(dropStockDark).observe(html, {
    childList: true,
    subtree: true,
  });
}
