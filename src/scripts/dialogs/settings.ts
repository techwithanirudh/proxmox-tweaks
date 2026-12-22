import release from "virtual:release";

import { onCreate } from "../lib/ext.ts";
import type { Config } from "../lib/ext.ts";
import { say } from "../lib/wording.ts";
import { checksDaily, openUpdate, setChecksDaily } from "../shell/update.ts";
import { appearanceTab } from "./appearance.ts";
import { formRows } from "./form.ts";

const everyConfig = (items: any): Config[] =>
  [items ?? []].flat().flatMap((c: Config) => [c, ...everyConfig(c.items)]);

function settingsIn(win: Config) {
  const all = everyConfig(win.items);
  const pick = (test: (c: Config) => boolean) => {
    const found = all.find(test);
    if (!found) {
      throw new Error("Proxmox moved a setting");
    }
    return { ...found };
  };
  return {
    button: (name: string) => ({
      ...pick((c) => c.xtype === "button" && c.name === name),
      cls: "",
    }),
    setting: (reference: string | RegExp) => ({
      ...pick((c) =>
        typeof reference === "string"
          ? c.reference === reference
          : reference.test(c.reference ?? "")
      ),
      margin: undefined,
    }),
  };
}

const optionText = (text: string) => {
  if (text === "auto") {
    return say("Auto", text);
  }
  return /^auto \(/.test(text) ? say("Collapse when empty", text) : text;
};

const withReadableOptions = (combo: Config) => ({
  ...combo,
  comboItems: combo.comboItems.map(([value, text]: [unknown, string]) => [
    value,
    optionText(text),
  ]),
  fieldLabel: combo.fieldLabel.replace(/:$/, ""),
});

const withButton = (field: Config, button: Config) => ({
  cls: "pt-set-row",
  items: [{ ...field, flex: 1, margin: 0 }, button],
  layout: { align: "middle", type: "hbox" },
  xtype: "container",
});

const tab = (title: string, items: Config[], more?: Config) => ({
  defaultType: "panel",
  items,
  layout: "auto",
  title,
  xtype: "container",
  ...more,
});

const updatesTab = () =>
  tab("Updates", [
    {
      items: [
        {
          fieldLabel: "Proxmox Tweaks",
          flex: 1,
          margin: 0,
          value: `Version ${release.version}`,
          xtype: "displayfield",
        },
        { handler: openUpdate, text: "Check now", xtype: "button" },
      ],
      layout: { align: "middle", type: "hbox" },
      margin: "0 0 12 0",
      xtype: "container",
    },
    {
      boxLabel: "Automatically check for updates",
      cls: "pt-check",
      listeners: { change: (_: unknown, on: boolean) => setChecksDaily(on) },
      value: checksDaily(),
      xtype: "checkbox",
    },
  ]);

function arrange(win: Config) {
  const { button, setting } = settingsIn(win);
  const notes: Config = setting("editNotesOnDoubleClick");
  const webInterface = tab(say("Interface", gettext("Webinterface Settings")), [
    ...formRows(
      [withReadableOptions(setting("summarycolumns"))],
      [withReadableOptions(setting("guestNotesCollapse"))]
    ),
    {
      ...notes,
      boxLabel: say("Double-click notes to edit them", notes.boxLabel),
      fieldLabel: "",
    },
    {
      cls: "pt-set-label",
      html: `<b>${say("Storage on the summary", gettext("Dashboard Storages"))}</b><span>${say("Pick the storages the totals should count. With none picked, all of them count.", "")}</span>`,
      xtype: "component",
    },
    { ...setting("dashboard-storages"), margin: "0 0 20 0" },
    withButton(
      {
        ...setting("savedUserName"),
        fieldLabel: say("Saved user name", gettext("Saved User Name")),
      },
      button("clear-username")
    ),
    withButton(
      {
        fieldLabel: gettext("Layout"),
        value: say("Column widths, sorting and sizes you changed", ""),
        xtype: "displayfield",
      },
      button("reset")
    ),
  ]);
  const terminal = tab(
    say("Terminal", "xterm.js"),
    [
      {
        ...setting("xtermform"),
        defaults: undefined,
        items: [
          ...formRows(
            [setting("fontFamily"), setting("letterSpacing")],
            [setting("fontSize"), setting("lineHeight")]
          ),
          {
            items: [
              { ...setting("xtermreset"), margin: "0 8 0 0" },
              setting("xtermsave"),
            ],
            layout: { pack: "end", type: "hbox" },
            xtype: "container",
          },
        ],
        layout: "auto",
      },
    ],
    { itemId: "xtermjs" }
  );
  const vnc = tab("noVNC", [
    { ...setting(/^noVNCScaling/), height: undefined, width: undefined },
  ]);
  win.items = [
    {
      bodyPadding: "20 0 0 0",
      border: false,
      deferredRender: false,
      activeTab: win.ptTab ?? 0,
      items: [appearanceTab(), webInterface, terminal, vnc, updatesTab()],
      listeners: {
        afterlayout: {
          delay: 50,
          fn: (tabs: Ext.tab.Panel) => {
            if (!tabs.destroyed) {
              tabs.setMinHeight(tabs.getHeight());
            }
          },
          single: true,
        },
      },
      plain: true,
      xtype: "tabpanel",
    },
  ];
  win.layout = { align: "stretch", type: "vbox" };
  win.width = 640;
}

export const openSettings = (ptTab?: string) =>
  Ext.create("PVE.window.Settings", { ptTab }).show();

export function installSettings() {
  onCreate(PVE.window.Settings, { before: arrange });
}
