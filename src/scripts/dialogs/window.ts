import { esc, icon, strip } from "../lib/dom.ts";
import { addClass, onCreate, wrap } from "../lib/ext.ts";
import { english, say } from "../lib/wording.ts";
import { arrangeFooter } from "./footer.ts";
import { keepInPlace } from "./placement.ts";
import { spaceParts, spaceWindow } from "./spacing.ts";
import { readableTitle, stepNote, titleHtml, wordsFor } from "./titles.ts";
import { isWizard } from "./wizard.ts";

const isOurs = (win: any) =>
  !(
    win.isToast ||
    /Toast|LoginWindow$/.test(win.$className) ||
    win.isXType("messagebox") ||
    win.xtype === "toast"
  );

function nameWindow(win: any) {
  const words = wordsFor(win);
  if (!win.title && !words) {
    return;
  }
  const title =
    typeof words?.title === "function" ? words.title(win) : words?.title;
  win.ptTitle = title ?? readableTitle(win.title);
  const note = words?.steps
    ? stepNote(words, 0, words.steps.length)
    : words?.note?.(win);
  win.title = say(titleHtml(win.ptTitle, note), titleHtml(strip(win.title)));
  win.iconCls = undefined;
}

function dressWindow(win: any) {
  if (win.ptDressed || !isOurs(win)) {
    return;
  }
  win.ptDressed = true;
  addClass(win, "pt-dlg");
  nameWindow(win);
  win.width = wordsFor(win)?.width ?? win.width;
  win.padding = 6;
  win.border = false;
  win.shadow = false;
  win.bodyBorder = false;
  arrangeFooter(win);
}

function arrangeWindow(win: any) {
  if (!win.ptDressed) {
    return;
  }
  const form = win.down("> form") ?? win.down("> inputpanel");
  const tables = win
    .query("tablepanel")
    .filter(
      (table: any) =>
        !table.floating &&
        !table.pickerField &&
        !table.up("[floating]:not(window)")
    );
  if (!(win instanceof Proxmox.window.Edit) && !isWizard(win)) {
    spaceWindow(win, form, tables);
  }
  spaceParts(win, form, tables);
  keepInPlace(win);
}

/** Our own wording and order for the fields of a few dialogs. */
function nameFields(win: any) {
  const words = wordsFor(win);
  if (!words?.fields || !english()) {
    return;
  }
  const field = (name: string) => win.down(`field[name=${name}]`);
  for (const [name, config] of Object.entries(words.fields)) {
    const target = field(name);
    if (target) {
      const cls = `${target.cls ?? ""} ${config.cls ?? ""}`;
      Object.assign(target, config, { cls });
    }
  }
  words.order?.forEach((name, i) => {
    const target = field(name);
    target?.ownerCt.move(target, i);
  });
  // The backup dialog explains its notes in a paragraph below them. Ours is a tooltip on the label.
  const notes = win instanceof PVE.window.Backup && field("notes-template");
  const hint = notes && notes.next("box");
  if (hint) {
    hint.hide();
    notes.afterLabelTextTpl = `<span class="pt-hint" data-qtip="${esc(hint.html)}">${icon("ph:question", 14)}</span>`;
  }
}

export function installWindows() {
  onCreate(Ext.window.Window, {
    after(win) {
      arrangeWindow(win);
      nameFields(win);
    },
    before: dressWindow,
  });
  wrap(Ext.window.Window, "getDefaultFocus", function (stock) {
    const field = stock();
    if (field?.isXType?.("combobox") && !this.containsFocus) {
      // Proxmox opens an editable list when it gets focus, here over the dialog.
      field.skip_expand_on_focus = true;
    }
    return field;
  });
  // Resize the dialog itself, not an outline of it, and never smaller than it can be used.
  wrap(Ext.window.Window, "initResizable", function (stock, config) {
    stock({ ...(typeof config === "object" ? config : {}), dynamic: true });
    const tracker = this.resizer?.resizeTracker;
    if (tracker) {
      const least = (size: unknown, floor: number) =>
        Math.min(floor, Number(size) || floor);
      tracker.minWidth = Math.max(tracker.minWidth, least(this.width, 400));
      tracker.minHeight = Math.max(tracker.minHeight, least(this.height, 240));
    }
  });
}
