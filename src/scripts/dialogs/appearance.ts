import { block, esc, icon } from "../lib/dom.ts";
import type { Palette, Scheme } from "../shell/palette.ts";
import presets from "../shell/presets.json";
import {
  MODES,
  chooseMode,
  choosePalette,
  fetchPalette,
  pickedMode,
  savedPalette,
} from "../shell/theme.ts";
import type { Mode } from "../shell/theme.ts";

const DRAWN = [
  "background",
  "card",
  "border",
  "muted-foreground",
  "primary",
] as const;
type Look = Pick<Scheme, (typeof DRAWN)[number]>;

const STOCK: Record<"light" | "dark", Look> = {
  dark: {
    background: "oklch(0.1 0 0)",
    border: "oklch(0.269 0 0)",
    card: "oklch(0.17 0 0)",
    "muted-foreground": "oklch(0.708 0 0)",
    primary: "oklch(0.51948 0.20916 260)",
  },
  light: {
    background: "oklch(0.9875 0 0)",
    border: "oklch(0.922 0 0)",
    card: "#fff",
    "muted-foreground": "oklch(0.556 0 0)",
    primary: "oklch(0.5772 0.2324 260)",
  },
};

const MODE_NAMES: Record<Mode, string> = {
  __default__: "Auto",
  crisp: "Light",
  "proxmox-dark": "Dark",
};

const looksOf = (palette?: Palette) => palette ?? STOCK;

const pane = (look: Look) =>
  `<span style="${esc(DRAWN.map((key) => `--sketch-${key}: ${look[key]}`).join(";"))}"><i></i><i></i><i></i></span>`;

const sketch = (looks: Look[]) =>
  `<span class="pt-sketch">${looks.map(pane).join("")}</span>`;

const choice = (attribute: string, on: boolean, looks: Look[], name: string) =>
  `<button type="button" ${attribute} aria-pressed="${on}">${sketch(looks)}<span>${esc(name)}</span></button>`;

const choices = (picked?: Palette): (Palette | undefined)[] => [
  undefined,
  ...presets,
  ...(picked && !presets.some(({ name }) => name === picked.name)
    ? [picked]
    : []),
];

function draw(shown: (Palette | undefined)[]) {
  const picked = savedPalette();
  const { dark, light } = looksOf(picked);
  const modes = (Object.keys(MODES) as Mode[])
    .map((key) =>
      choice(
        `class="pt-mode" data-mode="${key}"`,
        key === pickedMode(),
        { __default__: [light, dark], crisp: [light], "proxmox-dark": [dark] }[
          key
        ],
        MODE_NAMES[key]
      )
    )
    .join("");
  const themes = shown
    .map((palette, i) => {
      const looks = looksOf(palette);
      return choice(
        `class="pt-palette" data-index="${i}"`,
        palette?.name === picked?.name,
        [looks.light, looks.dark],
        palette?.name ?? "Default"
      );
    })
    .join("");
  return `<div class="pt-set-label"><b>Mode</b><span>Auto follows your system.</span></div>
<div class="pt-modes">${modes}</div>
<div class="pt-set-label pt-themes-head"><div><b>Theme</b><span>Colors for light and dark.</span></div><button type="button" class="pt-btn sm" data-add>${icon("ph:plus", 12)}Add theme</button></div>
<div class="pt-palettes">${themes}</div>`;
}

function addTheme(done: () => void) {
  const field: Ext.form.field.Text = Ext.create("Ext.form.field.Text", {
    emptyText: "https://tweakcn.com/themes/…",
    fieldLabel: "Link to a tweakcn theme",
    labelAlign: "top",
  });
  const add = async () => {
    try {
      choosePalette(await fetchPalette(field.getValue()));
      win.close();
      done();
    } catch (error) {
      field.markInvalid((error as Error).message);
    }
  };
  field.on("specialkey", (_: unknown, event: Ext.event.Event) => {
    if (event.getKeyName() === "ENTER") {
      add();
    }
  });
  const win: Ext.window.Window = Ext.create("Ext.window.Window", {
    bodyPadding: 20,
    buttons: [
      { handler: () => win.close(), text: "Cancel" },
      { cls: "pt-dlg-primary", handler: add, text: "Add" },
    ],
    defaultFocus: field,
    items: [
      {
        cls: "pt-set-label",
        html: `<span>Pick a theme on <a href="https://tweakcn.com/themes" target="_blank" rel="noreferrer">tweakcn.com</a> or make your own, then paste its link.</span>`,
        xtype: "component",
      },
      field,
    ],
    modal: true,
    title: "Add a theme",
    width: 440,
  });
  win.show();
}

export function appearanceTab() {
  let shown = choices(savedPalette());
  const body = block("pt-appearance", draw(shown));
  const redraw = () => {
    shown = choices(savedPalette());
    body.setHtml(draw(shown));
    body.updateLayout();
  };
  body.on("afterrender", () =>
    body.el.dom.addEventListener("click", ({ target }: MouseEvent) => {
      const button = (target as Element).closest<HTMLElement>("button");
      if (!button) {
        return;
      }
      if (button.dataset.mode) {
        chooseMode(button.dataset.mode as Mode);
      } else if (button.dataset.index) {
        choosePalette(shown[Number(button.dataset.index)]);
      } else if ("add" in button.dataset) {
        addTheme(redraw);
        return;
      }
      redraw();
    })
  );
  return {
    itemId: "appearance",
    items: [body],
    layout: "auto",
    title: "Appearance",
    xtype: "container",
  };
}
