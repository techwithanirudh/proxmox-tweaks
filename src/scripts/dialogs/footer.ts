import { strip } from "../lib/dom.ts";
import { addClass, isCheckbox, listOf } from "../lib/ext.ts";
import type { Config } from "../lib/ext.ts";
import { say, sentence } from "../lib/wording.ts";
import { wordsFor } from "./titles.ts";
import { isWizard } from "./wizard.ts";

const CANCEL = ["Cancel", "No", "Close", "Abort"];
const DANGER =
  /^(Stop|Remove|Destroy|Delete|Erase|Wipe|Reset|Rollback|Roll back|Force stop)\b/i;
const DISMISS = /^(Ok|OK|Done|Close)$/;
const CLEARER: Record<string, string> = {
  Finish: "Create",
  OK: "Save",
  Ok: "Done",
};
const SHOWN = /\.(TokenShow|TfaRecoveryShow|PBSKeyShow|ClusterInfoWindow)$/;

/** A footer item: a config, or a component Ext has made from one. */
type Item = Config | Ext.button.Button;

const textOf = (button?: Item) => strip(button?.text ?? "");
const isCancel = (button?: Item) => {
  const text = textOf(button);
  return CANCEL.some(
    (word) =>
      word.toLowerCase() === text.toLowerCase() || gettext(word) === text
  );
};
const is = (item: Item, xtype: keyof Widgets) =>
  item.xtype === xtype || !!item.isXType?.(xtype);

function change(button: Item, config: Config) {
  if (!button.isComponent) {
    return { ...button, ...config, cls: `${button.cls ?? ""} ${config.cls}` };
  }
  button.addCls(config.cls);
  if (config.text) {
    button.setText(config.text);
  }
  return button;
}

const takeOwnToolbar = (win: Ext.window.Window) => {
  const docked = listOf(win.dockedItems);
  const bar = docked.find((d) => d.dock === "bottom" && !d.isComponent);
  if (bar) {
    win.dockedItems = docked.filter((d) => d !== bar);
    win.buttons = bar.items.map((b: Config) => ({ ...b, margin: undefined }));
  }
};

const footerItems = (win: Ext.window.Window) =>
  listOf(win.buttons || win.fbar)
    .flatMap((item) =>
      item.items && !item.isComponent && !item.menu
        ? listOf(item.items)
        : [item]
    )
    .filter((item) => item && !["->", "-", " "].includes(item));

function cancelButton(win: Ext.window.Window, stock?: Item, main?: Item) {
  if (stock) {
    return change(stock, {
      cls: "pt-dlg-cancel",
      text: sentence(textOf(stock)),
    });
  }
  if (DISMISS.test(textOf(main)) && !(win instanceof Proxmox.window.Edit)) {
    return null;
  }
  const readOnly = wordsFor(win)?.readOnly || SHOWN.test(win.$className);
  return {
    cls: "pt-dlg-cancel",
    handler: () => win.close(),
    text: gettext(readOnly ? "Close" : "Cancel"),
    xtype: "button",
  };
}

function actionButton(win: Ext.window.Window, button: Item, isMain: boolean) {
  const words = wordsFor(win);
  const text = textOf(button);
  const primary =
    (isMain && !words?.readOnly) || (isWizard(win) && button.itemId === "next");
  const danger =
    DANGER.test(text) || win instanceof Proxmox.window.ConfirmRemoveDialog;
  const look = danger ? "pt-dlg-primary pt-dlg-danger" : "pt-dlg-primary";
  return change(button, {
    cls: primary ? look : "pt-dlg-plain",
    iconCls: button.isComponent ? undefined : "",
    text:
      isMain && words?.submit
        ? words.submit
        : say(CLEARER[text] ?? sentence(text), text),
  });
}

export function arrangeFooter(win: Ext.window.Window) {
  if (!win.buttons && !win.fbar) {
    takeOwnToolbar(win);
  }
  if (!win.buttons && !win.fbar) {
    return;
  }
  const items = footerItems(win);
  const help = items.filter((item) => is(item, "proxmoxHelpButton"));
  const checks = items.filter(isCheckbox);
  const buttons = items.filter(
    (item) => !help.includes(item) && !checks.includes(item)
  );
  const cancel = buttons.find(isCancel);
  const actions = buttons.filter((b) => b !== cancel);
  const main = actions.at(-1);

  for (const check of checks) {
    check.boxLabelAlign = "after";
    if (check.boxLabel === gettext("Advanced")) {
      check.boxLabel = say("Show advanced options", check.boxLabel);
      addClass(check, "pt-dlg-adv");
    }
  }
  for (const item of help) {
    if (item.isComponent) {
      item.addCls("pt-dlg-help");
    } else {
      item.cls = "pt-dlg-help";
    }
  }
  win.fbar = {
    cls: "pt-dlg-foot",
    height: 43,
    items: [
      cancelButton(win, cancel, main),
      ...help,
      { xtype: "tbfill" },
      ...checks,
      ...actions.map((b) => actionButton(win, b, b === main)),
    ].filter(Boolean),
  };
  win.buttons = undefined;
}
