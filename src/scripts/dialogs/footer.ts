import { strip } from "../lib/dom.ts";
import { addClass, isCheckbox, listOf } from "../lib/ext.ts";
import { say, sentence } from "../lib/wording.ts";
import { wordsFor } from "./titles.ts";
import { isWizard } from "./wizard.ts";

const CANCEL = /^(Cancel|No|Close|Abort)$/i;
const DANGER =
  /^(Stop|Remove|Destroy|Delete|Erase|Wipe|Reset|Rollback|Roll back|Force stop)\b/i;
const DISMISS = /^(Ok|OK|Done|Close)$/;
const CLEARER: Record<string, string> = {
  Finish: "Create",
  OK: "Save",
  Ok: "Done",
};
/** These show a secret or a result, and keep their buttons in a toolbar of their own. */
const SHOWN = /\.(TokenShow|TfaRecoveryShow|PBSKeyShow|ClusterInfoWindow)$/;

const textOf = (button: any) => strip(button?.text ?? "");
const is = (item: any, xtype: string) =>
  item.xtype === xtype || !!item.isXType?.(xtype);

/** A button is a config or, in some dialogs, already a component. */
function change(button: any, config: any) {
  if (!button.isComponent) {
    return { ...button, ...config, cls: `${button.cls ?? ""} ${config.cls}` };
  }
  button.addCls(config.cls);
  if (config.text) {
    button.setText(config.text);
  }
  return button;
}

const takeOwnToolbar = (win: any) => {
  const docked = listOf(win.dockedItems);
  const bar = docked.find((d) => d.dock === "bottom" && !d.isComponent);
  if (bar) {
    win.dockedItems = docked.filter((d) => d !== bar);
    win.buttons = bar.items;
  }
};

const footerItems = (win: any) =>
  listOf(win.buttons || win.fbar)
    .flatMap((item) =>
      item.items && !item.isComponent && !item.menu
        ? listOf(item.items)
        : [item]
    )
    .filter((item) => item && !["->", "-", " "].includes(item));

function cancelButton(win: any, stock: any, main: any) {
  if (stock) {
    return change(stock, {
      cls: "pt-dlg-cancel",
      text: sentence(textOf(stock)),
    });
  }
  // "Done" alone already closes the dialog.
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

function actionButton(win: any, button: any, isMain: boolean) {
  const words = wordsFor(win);
  const text = textOf(button);
  const primary =
    (isMain && !words?.readOnly) || (isWizard(win) && button.itemId === "next");
  const look = DANGER.test(text) ? "danger" : "primary";
  return change(button, {
    cls: `pt-dlg-${primary ? look : "plain"}`,
    iconCls: button.isComponent ? undefined : "",
    text:
      isMain && words?.submit
        ? words.submit
        : say(CLEARER[text] ?? sentence(text), text),
  });
}

/** Cancel and help on the left, the action on the right, whatever order Proxmox has them in. */
export function arrangeFooter(win: any) {
  if (!win.buttons && !win.fbar && SHOWN.test(win.$className)) {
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
  const cancel = buttons.find((b) => CANCEL.test(textOf(b)));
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
