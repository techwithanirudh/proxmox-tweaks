import { sentence } from "../lib/wording.ts";
import { mountLog } from "../log/log.ts";
import { arrangeSides } from "./form.ts";
import { isWizard } from "./wizard.ts";

export const inset = (bottom: number) => `2 18 ${bottom} 18`;

const LEAST_WIDTH = 460;

function spaceForm(win: any, form: any, tables: any[]) {
  if (form.bodyPadding) {
    form.bodyPadding = inset(0);
  }
  if (!tables.length) {
    win.height = undefined;
    if (form.width > 0) {
      form.width = undefined;
    }
  }
  const endsInField = win.down("> form")?.items.last()?.isXType("field");
  win.items.each((part: any) => {
    if (part.isXType("tablepanel")) {
      part.margin = "0 18 18 18";
    } else if (part.userCls === "pmx-hint") {
      part.margin = `${endsInField ? 0 : 18} 18 18 18`;
      part.padding = undefined;
    }
  });
}

function spaceFreeParts(win: any) {
  const parts = win.items.items.filter((part: any) => !part.hidden);
  const endsInField = parts.at(-1)?.items?.last?.()?.isXType("field");
  win.bodyPadding = inset(endsInField ? 0 : 18);
  parts.forEach((part: any, i: number) => {
    if (/^\d+ 10 \d+ 10$/.test(part.padding)) {
      const text = part.html && !part.userCls && i < parts.length - 1;
      part.padding = text ? "0 0 16 0" : undefined;
    }
  });
}

function sizeFields(win: any) {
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

export function spaceWindow(win: any, form: any, tables: any[]) {
  if (form) {
    spaceForm(win, form, tables);
  } else {
    spaceFreeParts(win);
  }
  sizeFields(win);
  if (win.maxHeight) {
    win.maxHeight = Math.max(win.maxHeight, 560);
  }
  if (!tables.length && !(win.width >= LEAST_WIDTH) && win.down("field")) {
    win.width = LEAST_WIDTH;
  }
  if (form?.layout?.type === "hbox") {
    arrangeSides(form);
    return;
  }
  win.items.each((part: any) => {
    if (part.isXType("field")) {
      part.width = "100%";
    }
  });
}

const lastParts = (part: any): any[] => {
  if (
    part.isXType("tablepanel") ||
    !part.items?.getCount ||
    part.isXType("fieldcontainer")
  ) {
    return [part];
  }
  const shown = part.items.items.filter(
    (item: any) => !item.hidden && !/hidden/.test(item.xtype ?? "")
  );
  if (part.isXType("tabpanel")) {
    return shown.flatMap(lastParts);
  }
  return shown.length ? lastParts(shown.at(-1)) : [];
};

function dropFieldMargins(win: any) {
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

function dressPlainText(win: any) {
  win.items.each((part: any) => {
    if (part.style?.["font-family"] === "monospace") {
      part.style = { ...part.style, "font-family": null, padding: null };
      part.addCls("pt-plain-text");
    }
  });
}

const LOOSE_NOTE = /^\s*<span class=['"]pmx-hint['"]/;
const FLUSH_ROW =
  "container[layout]:not([hidden]):not(field):not([cls~=pt-two])";

function boxNotes(win: any) {
  for (const note of win.query("component")) {
    if (typeof note.html === "string" && LOOSE_NOTE.test(note.html)) {
      note.height = undefined;
      note.padding = undefined;
      note.addCls("pmx-hint");
      if (note.previousSibling(FLUSH_ROW)) {
        note.margin = "16 0 18 0";
      }
    }
  }
}

function dressLogs(win: any) {
  for (const log of win.query("proxmoxJournalView, proxmoxLogView")) {
    win.width = Math.max(win.width, 880);
    win.height = Math.max(win.height, 500);
    win.minWidth = 640;
    win.minHeight = 320;
    mountLog(log, undefined, log.isXType("proxmoxLogView"));
  }
}

function nameButtons(win: any) {
  for (const button of win.query("button")) {
    const inFooter = button.up("toolbar[cls~=pt-dlg-foot]");
    if (!inFooter && button.text && typeof button.text === "string") {
      button.setText(sentence(button.text));
    }
  }
}

function spaceTabs(win: any) {
  for (const tabs of win.query("tabpanel")) {
    const hasTable = tabs.items.items.some((tab: any) =>
      tab.isXType("tablepanel")
    );
    if (!tabs.bodyPadding && hasTable) {
      tabs.getTabBar().addCls("pt-gap");
    }
  }
}

export function spaceParts(win: any, form: any, tables: any[]) {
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
  boxNotes(win);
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
