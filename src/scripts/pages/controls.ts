import { icon, strip, whenRendered } from "../lib/dom.ts";
import { say, sentence } from "../lib/wording.ts";
import { textOf } from "../shell/commands.ts";
import type { Command } from "../shell/commands.ts";

/** A toolbar item of any kind: the members of one kind are optional. */
export type Item = Ext.Component &
  Partial<
    Pick<Ext.button.Button, "enableToggle" | "isButton" | "menu" | "text">
  >;

const FILTER: Record<string, string> = {
  proxmoxNodeAPTHistory: "Filter by command or user",
  pveResourceGrid: "Filter by name, ID or tag",
};

const isAny = (item: Item, ...types: string[]) =>
  types.some((type) => item.isXType(type));
export const isSpacer = (item: Item) =>
  isAny(item, "tbfill", "tbseparator", "tbspacer");
export const isConsole = (item: Item) => item.isXType("pveConsoleButton");
export const isRemove = (item: Command) =>
  item.isXType("proxmoxStdRemoveButton") ||
  /^(Remove( Entry)?|Wipe Disk|Destroy|Delete)$/.test(textOf(item));
export const isAdd = (name: string) =>
  /^(Add|Create|Take Snapshot|Backup now|Upload)\b/.test(name);
const boundTo = (item: Item) => item.initialConfig?.bind ?? item.bind;

export const hide = (item: Item) => item.addCls("pt-gone");

function findFilter(items: Item[]) {
  return items.find((item): item is Ext.form.field.Text => {
    if (!item.isXType("textfield") || isAny(item, "combobox", "datefield")) {
      return false;
    }
    const before = item.previousSibling();
    const hints = [
      item.fieldLabel,
      before?.text,
      before?.previousSibling()?.text,
      item.emptyText,
    ];
    return (
      item.isXType("pveRecordSearchField") ||
      hints.some((hint) => /Search|Filter/i.test(strip(hint)))
    );
  });
}

function dressFilter(field: Ext.form.field.Text, host: Ext.Component) {
  field.setFieldLabel?.("");
  field.hideLabel = true;
  field.setWidth(224);
  field.addCls("pt-filter");
  field.setEmptyText(
    say(FILTER[host.xtype] ?? "Filter by name", gettext("Search"))
  );
  whenRendered(field, () =>
    field.el.dom.insertAdjacentHTML(
      "afterbegin",
      icon("ph:magnifying-glass", 18, "pt-search-icon")
    )
  );
}

function dressButton(button: Ext.button.Button) {
  if (!button.text && !boundTo(button)?.text) {
    return;
  }
  if (isRemove(button)) {
    button.addCls("pt-danger");
  }
  button.setIconCls("");
  if (!button.menu) {
    const { setText } = button;
    button.setText = (text: string) =>
      setText.call(button, sentence(strip(text)));
    button.setIconCls = () => button;
  }
  const caret =
    button.menu && !isConsole(button) ? icon("ph:caret-down", 12, "dim") : "";
  button.setText(sentence(textOf(button)) + caret);
  button.addCls("pt-b");
  if (isConsole(button)) {
    button.addCls("pt-plain");
  }
  for (const item of button.menu?.query("menuitem") ?? []) {
    if (item.text && !item.ptText) {
      item.ptText = true;
      item.setText(sentence(textOf(item)));
    }
  }
}

export const dressCombo = (combo: Ext.form.field.ComboBox) => {
  combo.setFieldLabel?.("");
  combo.hideLabel = true;
  combo.setWidth(128);
  combo.addCls("pt-field");
};

export interface Controls {
  filter?: Ext.form.field.Text;
  combo?: Ext.form.field.ComboBox;
  buttons: Ext.button.Button[];
  names: Map<Item, string>;
}

export function findControls(items: Item[]): Controls {
  const buttons = items.filter(
    (item) => item.isButton && !item.isXType("segmentedbutton")
  ) as Ext.button.Button[];
  return {
    buttons,
    combo: items.find((item) => item.isXType("combobox")),
    filter: findFilter(items),
    names: new Map(buttons.map((button) => [button, textOf(button)])),
  };
}

export function dressItems(
  host: Ext.Component,
  items: Item[],
  { buttons, filter }: Controls
) {
  if (filter) {
    dressFilter(filter, host);
  }
  buttons.forEach(dressButton);
  for (const item of items) {
    if (item.isXType("segmentedbutton")) {
      for (const part of item.query("button")) {
        part.setText(sentence(textOf(part)));
      }
    }
    const isText = item.isXType("tbtext") && !item.isButton;
    if (isText && (!boundTo(item)?.html || /^Search/.test(textOf(item)))) {
      hide(item);
    }
  }
}
