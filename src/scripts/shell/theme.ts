import { COLORS, readPalette } from "./palette.ts";
import type { Palette } from "./palette.ts";

const system = matchMedia("(prefers-color-scheme: dark)");
const COOKIE = "PVEThemeCookie";
export const MODES = {
  __default__: "auto",
  crisp: "light",
  "proxmox-dark": "dark",
} as const;
export type Mode = keyof typeof MODES;

export const pickedMode = (): Mode => {
  const [, picked = ""] =
    document.cookie.match(new RegExp(`${COOKIE}=([^;]*)`)) ?? [];
  return Object.hasOwn(MODES, picked) ? (picked as Mode) : "__default__";
};

const mode = () => {
  const named = MODES[pickedMode()];
  if (window.__ptMode) {
    return window.__ptMode;
  }
  if (named !== "auto") {
    return named;
  }
  return system.matches ? "dark" : "light";
};

const showMode = () => {
  document.documentElement.dataset.mode = mode();
};

export function chooseMode(picked: Mode) {
  const expires = new Date();
  expires.setFullYear(expires.getFullYear() + 10);
  Ext.util.Cookies.set(COOKIE, picked, expires);
  showMode();
}

const dropStockDark = () => {
  for (const link of document.querySelectorAll<HTMLLinkElement>(
    "link[href*='theme-proxmox-dark']"
  )) {
    link.media = "not all";
  }
};

export function applyTheme() {
  const html = document.documentElement;
  showMode();
  system.addEventListener("change", showMode);
  showPalette();
  dropStockDark();
  new MutationObserver(dropStockDark).observe(html, {
    childList: true,
    subtree: true,
  });
}

const PALETTE_KEY = "pt-palette";

const declare = (scheme: Palette["light"]) =>
  COLORS.map((key) => `--tc-${key}: ${scheme[key]};`).join("");

const parse = (text: string | null): unknown => {
  try {
    return JSON.parse(text ?? "");
  } catch {
    return null;
  }
};

export const savedPalette = () =>
  readPalette(parse(localStorage.getItem(PALETTE_KEY)));

export function showPalette(palette = savedPalette()) {
  const html = document.documentElement;
  document.querySelector("#pt-palette")?.remove();
  if (!palette) {
    delete html.dataset.palette;
    return;
  }
  const style = document.createElement("style");
  style.id = "pt-palette";
  style.textContent = `:root{${declare(palette.light)}}:root[data-mode="dark"]{${declare(palette.dark)}}`;
  html.append(style);
  html.dataset.palette = palette.name;
}

export function choosePalette(palette?: Palette) {
  if (palette) {
    const { dark, light, name } = palette;
    localStorage.setItem(
      PALETTE_KEY,
      JSON.stringify({ cssVars: { dark, light }, name })
    );
  } else {
    localStorage.removeItem(PALETTE_KEY);
  }
  showPalette(palette);
}

const themeId = (link: string) => {
  const text = link.trim();
  const id = URL.canParse(text)
    ? (new URL(text).searchParams.get("theme") ??
      new URL(text).pathname.split("/").findLast(Boolean))
    : text;
  return (id ?? "").replace(/\.json$/, "");
};

export async function fetchPalette(link: string) {
  const id = themeId(link);
  const answer = await fetch(
    `https://tweakcn.com/r/themes/${encodeURIComponent(id)}`,
    {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(15_000),
    }
  );
  const palette = answer.ok ? readPalette(await answer.json()) : undefined;
  if (!palette) {
    throw new Error(`tweakcn has no theme called ${id} (${answer.status})`);
  }
  return palette;
}
