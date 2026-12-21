import { attempt } from "../lib/dom.ts";
import { listOf, onCreate, wrap } from "../lib/ext.ts";
import { say, sentence } from "../lib/wording.ts";
import { readableTitle, stepNote, titleHtml, wordsFor } from "./titles.ts";

type Flow = "createPlainFlow" | "createSanFlow";

const WIDTH = 672;
const TABLE_STEP_HEIGHT = 600;
const isMulti = (step: Ext.Component) => /^pveMulti/.test(step.xtype ?? "");

export const isWizard = (win: object) =>
  win instanceof PVE.window.Wizard ||
  (!!PVE.storage?.AddWizard && win instanceof PVE.storage.AddWizard);

const CONTENT =
  "field,fieldcontainer,fieldset,tablepanel,button,component[cls~=pmx-hint]";
const bottomOf = (root: Ext.container.Container) =>
  Math.max(
    ...root
      .query(CONTENT)
      .filter(
        (c: Ext.Component) =>
          c.rendered &&
          !c.floating &&
          c.isVisible(true) &&
          !c.el.dom.parentElement.closest(".x-grid-view")
      )
      .map((c: Ext.Component) => c.el.dom.getBoundingClientRect().bottom)
  );

const fillsWithTable = (step: Ext.container.Container) =>
  step
    .query("tablepanel")
    .some(
      (table: Ext.panel.Table) =>
        !table.floating &&
        !table.pickerField &&
        table.isVisible(true) &&
        (table.ownerCt === step || table.flex)
    );

function nameStep(win: Ext.window.Window, tabs: Ext.tab.Panel) {
  const words = wordsFor(win);
  if (words?.steps) {
    const at = tabs.items.indexOf(tabs.getActiveTab());
    const note = stepNote(words, at, tabs.items.getCount());
    win.setTitle(say(titleHtml(win.ptTitle, note), win.title));
  }
}

function heightFor(
  win: Ext.window.Window,
  step: Ext.panel.Panel,
  form?: Ext.panel.Panel
) {
  const top =
    step.el.dom.getBoundingClientRect().top - (step.body?.dom.scrollTop ?? 0);
  const around = win.el.dom.offsetHeight - step.el.dom.offsetHeight;
  const advancedHeight = isMulti(step) ? 43 : 33;
  const hasAdvanced = win.el.dom.querySelector(".pt-dlg-adv");
  const advanced = hasAdvanced ? advancedHeight : 0;
  return Math.round(bottomOf(form ?? step) - top + 18 + advanced + around);
}

function fitStep(win: Ext.window.Window, tabs: Ext.tab.Panel) {
  if (win.destroyed || !tabs.rendered) {
    return;
  }
  const step = tabs.getActiveTab();
  const multi = isMulti(step);
  const form = multi
    ? step.query("inputpanel").find((p: Ext.panel.Panel) => p.isVisible(true))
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

function followSteps(win: Ext.window.Window) {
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
    .find((box: Ext.Component) => box.hasCls("pt-dlg-adv"))
    ?.on("change", () => {
      requestAnimationFrame(fit);
      setTimeout(fit, 170);
    });
}

function arrangeAddStorage(win: PVE.storage.AddWizard) {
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
  const eachStep = (method: Flow, change: (step: Ext.panel.Panel) => void) =>
    wrap(AddStorage, method, (stock, ...args) => {
      const steps = stock(...args);
      attempt("add storage", () =>
        steps?.items.forEach((step: Ext.panel.Panel) => {
          step.title = sentence(step.title as string);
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
