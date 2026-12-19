import { icon, strip, whenRendered } from "../lib/dom.ts";
import { say, sentence } from "../lib/wording.ts";
import { textOf } from "../shell/commands.ts";

const FILTER: Record<string, string> = {
  proxmoxNodeAPTHistory: "Filter by command or user",
  pveResourceGrid: "Filter by name, ID or tag",
};

const isAny = (item: any, ...types: string[]) =>
  types.some((type) => item.isXType(type));
export const isSpacer = (item: any) =>
  isAny(item, "tbfill", "tbseparator", "tbspacer");
export const isConsole = (item: any) => item.isXType("pveConsoleButton");
export const isRemove = (item: any) =>
  item.isXType("proxmoxStdRemoveButton") ||
  /^(Remove( Entry)?|Wipe Disk|Destroy|Delete)$/.test(textOf(item));
export const isAdd = (name: string) =>
  /^(Add|Create|Take Snapshot|Backup now|Upload)\b/.test(name);
const boundTo = (item: any) => item.initialConfig?.bind ?? item.bind;

export const hide = (item: any) => item.addCls("pt-gone");

/** Proxmox says what a field is for in its label, in a text before it, or in the field. */
function findFilter(items: any[]) {
  return items.find((item) => {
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

function dressFilter(field: any, host: any) {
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

function dressButton(button: any) {
  if (!button.text && !boundTo(button)?.text) {
    return;
  }
  if (isRemove(button)) {
    button.addCls("pt-danger");
  }
  button.setIconCls("");
  if (!button.menu) {
    // Some change their own text and icon later.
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

export const dressCombo = (combo: any) => {
  combo.setFieldLabel?.("");
  combo.hideLabel = true;
  combo.setWidth(128);
  combo.addCls("pt-field");
};

export interface Controls {
  filter?: any;
  combo?: any;
  buttons: any[];
  /** Proxmox's names of the buttons, from before we changed them. */
  names: Map<any, string>;
}

export function findControls(items: any[]): Controls {
  const buttons = items.filter(
    (item) => item.isButton && !item.isXType("segmentedbutton")
  );
  return {
    buttons,
    combo: items.find((item) => item.isXType("combobox")),
    filter: findFilter(items),
    names: new Map(buttons.map((button) => [button, textOf(button)])),
  };
}

export function dressItems(
  host: any,
  items: any[],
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
    // Labels of what comes next. A text that Proxmox changes later stays.
    const isText = item.isXType("tbtext") && !item.isButton;
    if (isText && (!boundTo(item)?.html || /^Search/.test(textOf(item)))) {
      hide(item);
    }
  }
}
