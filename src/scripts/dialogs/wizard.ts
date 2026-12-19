import { attempt } from "../lib/dom.ts";
import { listOf, onCreate, wrap } from "../lib/ext.ts";
import { say, sentence } from "../lib/wording.ts";
import { readableTitle, stepNote, titleHtml, wordsFor } from "./titles.ts";

const WIDTH = 672;
const TABLE_STEP_HEIGHT = 600;
/** A step for several disks shows a list beside its form. */
const isMulti = (step: any) => /^pveMulti/.test(step.xtype ?? "");

/** Proxmox 9.3 builds "Add storage" as a wizard of its own class. */
export const isWizard = (win: any) =>
  win instanceof PVE.window.Wizard ||
  (!!PVE.storage?.AddWizard && win instanceof PVE.storage.AddWizard);

const CONTENT =
  "field,fieldcontainer,fieldset,tablepanel,button,component[cls~=pmx-hint]";
const bottomOf = (root: any) =>
  Math.max(
    ...root
      .query(CONTENT)
      .filter(
        (c: any) =>
          c.rendered &&
          !c.floating &&
          c.isVisible(true) &&
          !c.el.dom.parentElement.closest(".x-grid-view")
      )
      .map((c: any) => c.el.dom.getBoundingClientRect().bottom)
  );

const fillsWithTable = (step: any) =>
  step
    .query("tablepanel")
    .some(
      (table: any) =>
        !table.floating &&
        !table.pickerField &&
        table.isVisible(true) &&
        (table.ownerCt === step || table.flex)
    );

function nameStep(win: any, tabs: any) {
  const words = wordsFor(win);
  if (words?.steps) {
    const at = tabs.items.indexOf(tabs.getActiveTab());
    const note = stepNote(words, at, tabs.items.getCount());
    win.setTitle(say(titleHtml(win.ptTitle, note), win.title));
  }
}

/** How tall the dialog has to be to show all of a step. */
function heightFor(win: any, step: any, form: any) {
  const top =
    step.el.dom.getBoundingClientRect().top - (step.body?.dom.scrollTop ?? 0);
  const around = win.el.dom.offsetHeight - step.el.dom.offsetHeight;
  const advancedHeight = isMulti(step) ? 43 : 33;
  const hasAdvanced = win.el.dom.querySelector(".pt-dlg-adv");
  const advanced = hasAdvanced ? advancedHeight : 0;
  return Math.round(bottomOf(form ?? step) - top + 18 + advanced + around);
}

/** Proxmox gives every step the same height. Ours is as tall as the step it shows. */
function fitStep(win: any, tabs: any) {
  if (win.destroyed || !tabs.rendered) {
    return;
  }
  const step = tabs.getActiveTab();
  const multi = isMulti(step);
  const form = multi
    ? step.query("inputpanel").find((p: any) => p.isVisible(true))
    : step;
  win.toggleCls("pt-no-adv", !!step.down("> grid"));
  nameStep(win, tabs);

  const wanted = heightFor(win, step, form);
  const most = Ext.getBody().getHeight() - 48;
  const tooTall = wanted > most;
  step.toggleCls("pt-tall", !multi && tooTall);
  win.toggleCls("pt-scrolls", !multi && tooTall);
  if (multi) {
    form?.toggleCls("pt-squeeze", tooTall);
  }

  const height =
    !multi && fillsWithTable(step)
      ? TABLE_STEP_HEIGHT
      : Math.min(Math.max(wanted, multi ? 480 : 300), most);
  if (Number.isFinite(height) && Math.abs(height - win.getHeight()) > 1) {
    win.setHeight(height);
  }
}

function followSteps(win: any) {
  const tabs = win.down("#wizcontent");
  tabs.getTabBar().addCls("pt-steps");
  const fit = () => attempt("wizard", () => fitStep(win, tabs));
  const refit = () => {
    // Bindings show and hide fields a moment later. Ask for them now, so the height is right at once.
    attempt("wizard", () => {
      for (const component of [win, ...win.query("component")]) {
        component.getViewModel?.()?.notify();
      }
    });
    fit();
    fit();
    requestAnimationFrame(fit);
    setTimeout(fit, 150);
  };
  tabs.on("tabchange", refit);
  win.on("show", refit, null, { single: true });
  win.on("resize", () => setTimeout(fit, 30), null, { single: true });

  for (const tags of win.query("pveTagEditContainer")) {
    tags.on("resize", () =>
      setTimeout(() => {
        fit();
        if (tags.el.contains(document.activeElement)) {
          tags.el.dom.scrollIntoView({ block: "nearest" });
        }
      }, 0)
    );
  }
  win
    .query("checkbox")
    .find((box: any) => box.hasCls("pt-dlg-adv"))
    ?.on("change", () => {
      requestAnimationFrame(fit);
      setTimeout(fit, 170);
    });
}

function arrangeAddStorage(win: any) {
  win.width = 760;
  win.height = 600;
  const { setTitle } = win;
  win.setTitle = function (title: string) {
    return setTitle.call(
      this,
      /pt-dlg-title/.test(title) ? title : titleHtml(readableTitle(title))
    );
  };
  win.setTitle(gettext("Add Storage"));
  if (win.typeTab) {
    win.typeTab.padding = "20 18 18 18";
  }
  followSteps(win);
}

export function installWizards() {
  onCreate(PVE.window.Wizard, {
    after: followSteps,
    before(win) {
      for (const step of listOf(win.items)) {
        const bottom = step.layout === "fit" ? 18 : 0;
        step.padding = `20 18 ${isMulti(step) ? 56 : bottom} 18`;
      }
      win.width = /qemu|lxc/.test(win.$className)
        ? WIDTH
        : Math.max(Number(win.width ?? 0), WIDTH);
    },
  });

  const AddStorage = PVE.storage?.AddWizard;
  onCreate(AddStorage, { after: arrangeAddStorage });
  const eachStep = (method: string, change: (step: any) => void) =>
    wrap(AddStorage as any, method, (stock, ...args) => {
      const steps = stock(...args);
      attempt("add storage", () =>
        steps?.items.forEach((step: any) => {
          step.title = sentence(step.title);
          change(step);
        })
      );
      return steps;
    });
  eachStep("createPlainFlow", (step) => {
    step.padding = "18 0 0 0";
    step.bodyPadding = "2 18 0 18";
  });
  eachStep("createSanFlow", (step) => {
    step.padding = "20 18 52 18";
  });
}
