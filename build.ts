import { readFileSync, readdirSync, watch, writeFileSync } from "node:fs";
import { join } from "node:path";

import { context } from "esbuild";
import type { Plugin } from "esbuild";
import { compile } from "sass";

import { version as packageVersion } from "./package.json";
import { blankFont } from "./tools/blank-font.ts";
import { quickSelectors } from "./tools/lite-selectors.ts";

const root = import.meta.dirname;
const version = process.env.VERSION ?? packageVersion;
const site = "https://proxmox-tweaks.vercel.app";
const scriptName = "proxmox-tweaks.user.js";
const liteName = "proxmox-tweaks-lite.user.css";
const modules = join(root, "node_modules");

const iconPath = (name: string) => {
  const weight = name.match(/-(?<weight>fill|bold)$/u)?.groups?.weight;
  const svg = readFileSync(
    join(
      modules,
      "@phosphor-icons/core/assets",
      weight ?? "regular",
      `${name}.svg`
    ),
    "utf-8"
  );
  return [...svg.matchAll(/ d="(?<path>[^"]+)"/gu)]
    .map((match) => match.groups?.path)
    .join("");
};

const mask = (name: string) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><path d="${iconPath(name)}"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
};

const names = (text: string, pattern: RegExp) => [
  ...new Set([...text.matchAll(pattern)].map((match) => match[1])),
];

const scripts = () =>
  readdirSync(join(root, "src/scripts"), { recursive: true })
    .map(String)
    .filter((file) => file.endsWith(".ts"))
    .toSorted()
    .map((file) => readFileSync(join(root, "src/scripts", file), "utf-8"))
    .join("\n");

const buildIcons = () =>
  Object.fromEntries(
    names(scripts(), /"ph:([a-z0-9-]+)"/gu)
      .toSorted()
      .map((name) => [name, iconPath(name)])
  );

// The lite style restyles the main page only, "/" with its hash: not the consoles Proxmox opens
// in frames and windows ("/?console=…"), nor the manual or the API viewer.
const litePages = "https://[^/]+:8006/([?](?!console=)[^#]*)?(#.*)?";

// The lite style's Inter also knows the userscript's wording: see tools/lite-font.py.
const liteFont = (name: string) =>
  readFileSync(join(root, `src/styles/lite/${name}.woff2`)).toString("base64");

const interFont = () =>
  readFileSync(
    join(
      modules,
      "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2"
    )
  ).toString("base64");

// Only the characters a data URI in CSS must escape: a third smaller than encodeURIComponent.
const liteMask = (name: string, fill = "black") => {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 256 256' fill='${fill}'><path d='${iconPath(name)}'/></svg>`;
  return `url("data:image/svg+xml,${svg.replaceAll(/[%#<>"]/gu, encodeURIComponent)}")`;
};

// Each family deletes only the characters in its range, so one font serves them all.
const blankFaces = () => {
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  const src = `url(data:font/ttf;base64,${blankFont(` '():;${letters}`)}) format("truetype")`;
  return Object.entries({
    "Blank Brackets": "U+28-29",
    "Blank Colon": "U+3A",
    "Blank Letters": "U+20,U+3A-3B,U+41-5A,U+61-7A",
    "Blank Quote": "U+27",
  })
    .map(
      ([family, range]) =>
        `@font-face{font-family:"${family}";src:${src};unicode-range:${range}}`
    )
    .join("");
};

const buildLite = () => {
  const { css } = compile(join(root, "src/styles/lite/main.scss"), {
    style: "compressed",
    charset: false,
  });
  const unknown = names(css, /var\(--(?![iw]-)([a-z0-9-]+)/gu).filter(
    (name) => !css.includes(`--${name}:`)
  );
  if (unknown.length) {
    throw new Error(`Undefined in the lite style: --${unknown.join(", --")}`);
  }
  // --i-name is a mask, --w-name the same icon drawn white, for a background image.
  const icons = [
    ...names(css, /var\(--i-([a-z0-9-]+)\)/gu).map(
      (name) => `--i-${name}:${liteMask(name)}`
    ),
    ...names(css, /var\(--w-([a-z0-9-]+)\)/gu).map(
      (name) => `--w-${name}:${liteMask(name, "white")}`
    ),
  ].join(";");
  const header = `/* ==UserStyle==
@name         Proxmox Tweaks Lite
@namespace    proxmox-tweaks
@version      ${version}
@description  Restyles the Proxmox VE web interface with CSS alone, in light and dark
@homepageURL  ${site}/
@updateURL    ${site}/${liteName}
@license      MIT
@preprocessor default
==/UserStyle== */`;
  const body = `@font-face{font-family:"Inter Variable";font-weight:100 900;font-display:block;src:url(data:font/woff2;base64,${liteFont("inter-lite")}) format("woff2")}@font-face{font-family:"Inter Tint";font-weight:100 900;font-display:block;src:url(data:font/woff2;base64,${liteFont("inter-tint")}) format("woff2")}@font-face{font-family:"Inter Low";font-display:block;src:url(data:font/woff2;base64,${liteFont("inter-low")}) format("woff2");unicode-range:U+30-39}${blankFaces()}:root{${icons}}${quickSelectors(css)}`;
  writeFileSync(
    join(root, `dist/${liteName}`),
    `${header}\n@-moz-document regexp("${litePages}") {\n${body}\n}\n`
  );
};

const buildCss = () => {
  const { css } = compile(join(root, "src/styles/main.scss"), {
    style: "compressed",
    charset: false, // the byte order mark it would add breaks the rule after it
  });
  const unknown = names(css, /var\(--(?!i-)([a-z0-9-]+)/gu).filter(
    (name) => !css.includes(`--${name}:`) && !scripts().includes(`--${name}`)
  );
  if (unknown.length) {
    throw new Error(`Undefined in the styles: --${unknown.join(", --")}`);
  }
  const icons = names(css, /var\(--i-([a-z0-9-]+)\)/gu)
    .map((name) => `--i-${name}:${mask(name)}`)
    .join(";");
  return `@font-face{font-family:"Inter Variable";font-weight:100 900;font-display:block;src:url(data:font/woff2;base64,${interFont()}) format("woff2")}:root{${icons}}${css}`;
};

const watchDirs = ["src/scripts", "src/styles"].flatMap((dir) => [
  join(root, dir),
  ...readdirSync(join(root, dir), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => join(root, dir, entry.name)),
]);

const virtual: Plugin = {
  name: "virtual",
  setup(build) {
    // esbuild runs these filters in Go, which has no u flag.
    build.onResolve({ filter: /^virtual:/ }, ({ path }) => ({
      namespace: "virtual",
      path,
    }));
    const contents: Record<string, () => unknown> = {
      "virtual:css": buildCss,
      "virtual:icons": buildIcons,
      "virtual:release": () => ({
        script: `${site}/${scriptName}`,
        site,
        version,
      }),
    };
    build.onLoad({ filter: /./, namespace: "virtual" }, ({ path }) => ({
      contents: `export default ${JSON.stringify(contents[path]?.())}`,
      watchDirs,
    }));
  },
};

const icon = readFileSync(
  join(root, "website/public/icon.svg"),
  "utf-8"
).trim();

const banner = `// Seeing this text instead of an install page? Your browser has no script manager yet.
// Install Violentmonkey (https://violentmonkey.github.io) or Tampermonkey (https://www.tampermonkey.net),
// then open this page again. Help: ${site}/docs

// ==UserScript==
// @name         Proxmox Tweaks
// @namespace    proxmox-tweaks
// @version      ${version}
// @description  Restyles the Proxmox VE web interface, in light and dark
// @icon         data:image/svg+xml,${encodeURIComponent(icon)}
// @homepageURL  ${site}/
// @downloadURL  none
// @include      /^https:\\/\\/[^/]+:8006\\//
// @run-at       document-start
// @grant        none
// @noframes
// ==/UserScript==`;

const bundle = await context({
  absWorkingDir: root,
  banner: { js: banner },
  bundle: true,
  charset: "utf8",
  entryPoints: ["src/scripts/main.ts"],
  format: "iife",
  legalComments: "none",
  logLevel: "info",
  outfile: `dist/${scriptName}`,
  plugins: [virtual],
  target: "es2022",
  // Without this, esbuild reads "strict" from tsconfig.json and adds "use strict", which breaks Ext's callParent.
  tsconfigRaw: {},
});
if (process.argv.includes("--watch")) {
  await bundle.watch();
  watch(join(root, "src/styles"), { recursive: true }, buildLite);
} else {
  await bundle.rebuild();
  await bundle.dispose();
}
buildLite();
