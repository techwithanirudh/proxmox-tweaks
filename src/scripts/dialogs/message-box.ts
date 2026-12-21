import { attempt, esc, strip } from "../lib/dom.ts";
import { wrap } from "../lib/ext.ts";
import type { Config } from "../lib/ext.ts";
import { sentence } from "../lib/wording.ts";
import { readQuestion } from "./question.ts";
import { inset } from "./spacing.ts";
import { readableTitle } from "./titles.ts";

type Box = Ext.window.MessageBox;
// Short, so the lines that use them keep their length.
type Btn = Ext.button.Button;
type Cmp = Ext.Component;

const RISKY =
  /\b(stop|remove|destroy|delete|erase|wipe|rollback|data loss|permanently|reset)\b/i;

function dressBox(box: Box) {
  box.addCls("pt-dlg pt-msg");
  box.padding = 6;
  box.bodyPadding = inset(18);
  box.border = false;
  box.shadow = false;
  if (box.topContainer) {
    box.topContainer.padding = 0;
  }
}

function optionsFor(config?: Config) {
  if (!Ext.isObject(config)) {
    return config;
  }
  const options: Config = { minHeight: 1, width: 448, ...config };
  if ((config.wait || config.progress) && !config.title) {
    options.title = config.message ?? config.msg;
    delete options.message;
    delete options.msg;
  }
  return options;
}

function nameBox(box: Box, question: ReturnType<typeof readQuestion>) {
  const unnamed = strip(box.title) === strip(gettext("Confirm"));
  if (question?.title && unnamed) {
    box.setTitle(question.title);
    if (question.rest) {
      box.msg.setHtml(question.rest);
    } else {
      box.msg.hide();
    }
  } else if (typeof box.title === "string") {
    box.setTitle(esc(readableTitle(box.title)));
  }
}

function showProgress(box: Box, wait: boolean) {
  const bar = box.progressBar;
  const busy = !!bar && !bar.hidden;
  if (busy) {
    bar.setMargin(wait ? "8 0 0 0" : 0);
    box.setTitle(strip(box.title).replace(/\.{3}$/, "…"));
  }
  box.toggleCls("pt-msg-busy", busy);
  box.toggleCls("pt-msg-wait", busy && wait);
}

function nameButton(
  button: Ext.button.Button,
  verb: string | undefined,
  danger: boolean
) {
  const yes = button.itemId === "yes";
  const stock = sentence(strip(button.text));
  const ours = yes && verb ? sentence(verb) : gettext("Cancel");
  button.setText(verb ? ours : stock);
  button.removeCls("pt-dlg-danger");
  button.addCls(
    /yes|ok/.test(button.itemId) ? "pt-dlg-primary" : "pt-dlg-cancel"
  );
  if (yes && danger) {
    button.addCls("pt-dlg-danger");
  }
}

const messageOf = (box: Box, config?: Config) =>
  String(
    box.msg?.value ?? box.msg?.html ?? config?.msg ?? config?.message ?? ""
  ).trim();

function arrangeBox(box: Box, config?: Config) {
  const html = messageOf(box, config);
  const buttons = (box.msgButtons ?? []).filter((b: Btn) => !b.hidden);
  const yesNo =
    buttons.length === 2 && buttons.every((b: Btn) => /yes|no/.test(b.itemId));
  const question = yesNo ? readQuestion(html) : null;
  const danger = RISKY.test(strip(html)) || config?.icon === Ext.Msg.WARNING;

  nameBox(box, question);
  box.iconComponent?.hide();
  showProgress(box, !!config?.wait);
  box.toggleCls(
    "pt-msg-bare",
    !!box.promptContainer?.items.items.every((item: Cmp) => item.hidden)
  );
  box.updateLayout();
  for (const button of buttons) {
    nameButton(button, question?.verb, danger);
  }
  box.center();
}

export function installMessageBox() {
  wrap(Ext.window.MessageBox, "show", function (stock, config) {
    if (!this.rendered) {
      attempt("message", () => dressBox(this));
    }
    const shown = stock(optionsFor(config));
    attempt("message", () => arrangeBox(this, config));
    return shown;
  });
}
