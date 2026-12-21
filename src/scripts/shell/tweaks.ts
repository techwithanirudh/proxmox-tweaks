import release from "virtual:release";

import { block, esc } from "../lib/dom.ts";
import type { Palette } from "./palette.ts";
import presets from "./presets.json";
import { choosePalette, fetchPalette, savedPalette } from "./theme.ts";
import { checksDaily, openUpdate, setChecksDaily } from "./update.ts";

const STRIPES = ["background", "primary", "foreground"] as const;

const swatch = (palette?: Palette) => {
  const looks = STRIPES.flatMap((key, i) =>
    palette
      ? [
          `--tc-l${i}: ${palette.light[key]}`,
          `--tc-d${i}: ${palette.dark[key]}`,
        ]
      : []
  );
  return `<span class="pt-swatch" style="${esc(looks.join(";"))}"><i></i><i></i><i></i></span>`;
};

const choices = (picked?: Palette): (Palette | undefined)[] => [
  undefined,
  ...presets,
  ...(picked && !presets.some(({ name }) => name === picked.name)
    ? [picked]
    : []),
];

const tiles = (shown: (Palette | undefined)[], picked?: Palette) =>
  shown
    .map(
      (palette, i) =>
        `<button type="button" class="pt-palette" data-index="${i}" aria-pressed="${palette?.name === picked?.name}">${swatch(palette)}<span>${esc(palette?.name ?? "Default")}</span></button>`
    )
    .join("");

function picker() {
  let shown = choices(savedPalette());
  const grid = block("pt-palettes", tiles(shown, savedPalette()), {
    margin: "0 0 16 0",
  });
  const draw = () => {
    const picked = savedPalette();
    shown = choices(picked);
    grid.setHtml(tiles(shown, picked));
    grid.updateLayout();
  };
  grid.on("afterrender", () =>
    grid.el.dom.addEventListener("click", ({ target }: MouseEvent) => {
      const tile = (target as Element).closest<HTMLElement>(".pt-palette");
      if (tile) {
        choosePalette(shown[Number(tile.dataset.index)]);
        draw();
      }
    })
  );
  return { draw, grid };
}

function linkRow(draw: () => void) {
  const field: Ext.form.field.Text = Ext.create("Ext.form.field.Text", {
    emptyText: "tweakcn.com/themes/…",
    fieldLabel: "Theme from tweakcn",
    flex: 1,
    labelAlign: "top",
    margin: "0 8 0 0",
  });
  const load = async () => {
    try {
      choosePalette(await fetchPalette(field.getValue()));
      field.reset();
      draw();
    } catch (error) {
      field.markInvalid((error as Error).message);
    }
  };
  field.on("specialkey", (_: unknown, event: Ext.event.Event) => {
    if (event.getKeyName() === "ENTER") {
      load();
    }
  });
  return {
    cls: "pt-set-row",
    items: [field, { handler: load, text: "Load", xtype: "button" }],
    layout: { align: "end", type: "hbox" },
    xtype: "container",
  };
}

export function openTweaks() {
  const { draw, grid } = picker();
  const win: Ext.window.Window = Ext.create("Ext.window.Window", {
    bodyPadding: 20,
    buttons: [
      {
        cls: "pt-dlg-primary",
        handler: () => win.close(),
        text: "Done",
      },
    ],
    items: [
      {
        cls: "pt-set-label",
        html: "<b>Theme</b><span>Colors for both light and dark. Your light or dark choice stays as it is.</span>",
        xtype: "component",
      },
      grid,
      linkRow(draw),
      {
        cls: "pt-set-label pt-set-top",
        html: `<b>Updates</b><span>You have version ${esc(release.version)}.</span>`,
        xtype: "component",
      },
      {
        boxLabel: "Check for a new version once a day",
        cls: "pt-check",
        listeners: { change: (_: unknown, on: boolean) => setChecksDaily(on) },
        value: checksDaily(),
        xtype: "checkbox",
      },
      { handler: openUpdate, text: "Check now", xtype: "button" },
    ],
    modal: true,
    title: "Tweaks settings",
    width: 560,
  });
  win.show();
}
