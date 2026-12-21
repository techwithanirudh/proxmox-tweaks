import { sentence } from "../lib/wording.ts";
import { mountLog } from "../log/log.ts";
import { arrangeSides } from "./form.ts";
import { isWizard } from "./wizard.ts";

export const inset = (bottom: number) => `2 18 ${bottom} 18`;

const LEAST_WIDTH = 460;

/** A dialog's form: an Ext form panel or a Proxmox input panel. */
type Form = Ext.form.Panel | Proxmox.panel.InputPanel;
/** A part of a dialog: any component, maybe holding more. */
type Part = Ext.container.Container;

function spaceForm(
  win: Ext.window.Window,
  form: Form,
  tables: Ext.panel.Table[]
) {
  if (form.bodyPadding) {
    form.bodyPadding = inset(0);
  }
  if (!tables.length) {
    win.height = undefined;
    if ((form.width as number) > 0) {
      form.width = undefined;
    }
  }
  const endsInField = win.down("> form")?.items.last()?.isXType("field");
  win.items.each((part: Part) => {
    if (part.isXType("tablepanel")) {
      part.margin = "0 18 18 18";
    } else if (part.userCls === "pmx-hint") {
      part.margin = `${endsInField ? 0 : 18} 18 18 18`;
      part.padding = undefined;
    }
  });
}

function spaceFreeParts(win: Ext.window.Window) {
  const parts = win.items.items.filter((part: Part) => !part.hidden);
  const endsInField = parts.at(-1)?.items?.last?.()?.isXType("field");
  win.bodyPadding = inset(endsInField ? 0 : 18);
  parts.forEach((part: Part, i: number) => {
    if (/^\d+ 10 \d+ 10$/.test(part.padding as string)) {
      const text = part.html && !part.userCls && i < parts.length - 1;
      part.padding = text ? "0 0 16 0" : undefined;
    }
  });
}

function sizeFields(win: Ext.window.Window) {
  for (const area of win.query("textarea[grow=true]")) {
    area.grow = false;
    area.height = 108 + 29;
  }
  for (const button of win.query(
    "container > button[cls~=proxmox-inline-button]"
  )) {
    button.width = 124;
    if (button.ownerCt.layout?.type === "hbox") {
      button.ownerCt.layout.align = "middle";
    }
  }
}

export function spaceWindow(
  win: Ext.window.Window,
  form: Form | undefined,
  tables: Ext.panel.Table[]
) {
  if (form) {
    spaceForm(win, form, tables);
  } else {
    spaceFreeParts(win);
  }
  sizeFields(win);
  if (win.maxHeight) {
    win.maxHeight = Math.max(win.maxHeight, 560);
  }
  if (
    !tables.length &&
    !((win.width as number) >= LEAST_WIDTH) &&
    win.down("field")
  ) {
    win.width = LEAST_WIDTH;
  }
  if (form?.layout?.type === "hbox") {
    arrangeSides(form);
    return;
  }
  win.items.each((part: Part) => {
    if (part.isXType("field")) {
      part.width = "100%";
    }
  });
}

const lastParts = (part: Part): Part[] => {
  if (
    part.isXType("tablepanel") ||
    !part.items?.getCount ||
    part.isXType("fieldcontainer")
  ) {
    return [part];
  }
  const shown = part.items.items.filter(
    (item: Part) => !item.hidden && !/hidden/.test(item.xtype ?? "")
  );
  if (part.isXType("tabpanel")) {
    return shown.flatMap(lastParts);
  }
  return shown.length ? lastParts(shown.at(-1)) : [];
};

function dropFieldMargins(win: Ext.window.Window) {
  for (const field of win.query("field,fieldcontainer")) {
    if (
      !field.rendered &&
      /^0 0 (5|10)(px)? 0$/.test(field.margin) &&
      !field.ownerCt.isXType("fieldcontainer")
    ) {
      field.margin = undefined;
    }
  }
}

function dressPlainText(win: Ext.window.Window) {
  win.items.each((part: Part) => {
    if (part.style?.["font-family"] === "monospace") {
      part.style = { ...part.style, "font-family": null, padding: null };
      part.addCls("pt-plain-text");
    }
  });
}

function dressLogs(win: Ext.window.Window) {
  for (const log of win.query("proxmoxJournalView, proxmoxLogView")) {
    win.width = Math.max(win.width as number, 880);
    win.height = Math.max(win.height as number, 500);
    win.minWidth = 640;
    win.minHeight = 320;
    mountLog(log, undefined, log.isXType("proxmoxLogView"));
  }
}

function nameButtons(win: Ext.window.Window) {
  for (const button of win.query("button")) {
    const inFooter = button.up("toolbar[cls~=pt-dlg-foot]");
    if (!inFooter && button.text && typeof button.text === "string") {
      button.setText(sentence(button.text));
    }
  }
}

function spaceTabs(win: Ext.window.Window) {
  for (const tabs of win.query("tabpanel")) {
    const hasTable = tabs.items.items.some((tab: Ext.Component) =>
      tab.isXType("tablepanel")
    );
    if (!tabs.bodyPadding && hasTable) {
      tabs.getTabBar().addCls("pt-gap");
    }
  }
}

export function spaceParts(
  win: Ext.window.Window,
  form: Form | undefined,
  tables: Ext.panel.Table[]
) {
  const wizard = isWizard(win);
  if (form && !form.bodyPadding && win.bodyPadding === 10) {
    win.bodyPadding = inset(0);
  }
  if (form && !wizard) {
    for (const part of lastParts(form)) {
      if (part.isXType("tablepanel")) {
        part.margin = "0 0 18 0";
      }
    }
  }
  dropFieldMargins(win);
  dressPlainText(win);
  dressLogs(win);
  for (const table of tables) {
    for (const bar of table.getDockedItems('toolbar[dock="bottom"]')) {
      bar.padding = "12 0 0";
    }
  }
  nameButtons(win);
  if (!wizard) {
    spaceTabs(win);
  }
}
