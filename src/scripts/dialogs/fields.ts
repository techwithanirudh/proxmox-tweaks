import { attempt, strip } from "../lib/dom.ts";
import { addClass, onCreate, wrap } from "../lib/ext.ts";
import { renamed, sentence } from "../lib/wording.ts";
import { arrangeForm } from "./form.ts";

/** A KVComboBox choice: the value, its label, then anything else Proxmox keeps. */
type Choice = [value: unknown, text: string, ...rest: unknown[]];

const withoutColon = (label: unknown) => String(label).replace(/:$/, "");

const wantsLabelOnTop = (
  field: Ext.form.field.Base | Ext.form.FieldContainer
) =>
  (field.labelAlign !== "top" &&
    field.up("window") &&
    !field.up("toolbar") &&
    !field.up("pveCorosyncLinkSelector")) ||
  field.up("toolbar")?.ptFilters;

function installLabels() {
  // Two classes share these hooks; only a field has a value, which the code checks for.
  // oxlint-disable-next-line typescript/no-explicit-any
  for (const cls of [Ext.form.field.Base, Ext.form.FieldContainer] as any[]) {
    onCreate(cls, {
      before(field: Ext.form.field.Base) {
        if (field.fieldLabel) {
          field.fieldLabel = sentence(withoutColon(field.fieldLabel));
        }
        field.labelSeparator = "";
      },
    });
    wrap(cls, "beforeRender", function (stock, ...args) {
      if (this.userCls === "pmx-hint" && typeof this.value === "string") {
        // Proxmox glues some sentences together.
        this.setValue(this.value.replaceAll(/\.(?=[A-Z][a-z]+ )/g, ". "));
      }
      if (wantsLabelOnTop(this)) {
        this.labelAlign = "top";
      }
      return stock(...args);
    });
  }
}

function installCheckboxes() {
  onCreate(Ext.form.field.Checkbox, {
    before(box) {
      if (typeof box.boxLabel === "string" && !/[<&]/.test(box.boxLabel)) {
        box.boxLabel = sentence(box.boxLabel);
      }
      if (box.isRadio) {
        return;
      }
      box.boxLabelAlign = "after";
      addClass(box, "pt-check");
      const reason = (box.initialConfig?.bind ?? box.bind)?.boxLabel;
      if (!box.fieldLabel || (box.boxLabel && !reason)) {
        return;
      }
      const label = sentence(strip(box.fieldLabel));
      box.boxLabel = label;
      box.fieldLabel = "";
      box.hideEmptyLabel = true;
      if (reason) {
        const { setBoxLabel } = box;
        box.setBoxLabel = function (why: string) {
          return setBoxLabel.call(this, why ? `${label} (${why})` : label);
        };
      }
    },
  });
}

function installFieldContainers() {
  onCreate(Ext.form.FieldContainer, {
    after(container) {
      const { items } = container;
      if (container.ptVbox) {
        items.each((item: Ext.Component, i: number) => {
          item.margin = i ? "8 0 0 0" : 0;
          if (item.isXType("fieldcontainer")) {
            item.height = 36;
          }
        });
      }
      if (container.layout?.type !== "hbox") {
        return;
      }
      const first = items.first();
      if (first?.xtype === "box" && first.flex && !first.html) {
        first.hide();
      }
      items.each((item: Ext.Component, i: number) => {
        const spaced = item.margin && !item.isXType("button");
        if (i && !spaced && !items.getAt(i - 1).hidden) {
          item.margin = "0 0 0 8";
        }
      });
    },
    before(container) {
      if ((container.layout?.type ?? container.layout) === "vbox") {
        container.ptVbox = true;
        addClass(container, "pt-vbox");
        container.layout = { align: "stretch", type: "vbox" };
      }
    },
  });
}

function installPickers() {
  wrap(Ext.form.field.Picker, "doAlign", function (stock, ...args) {
    stock(...args);
    attempt("list", () => {
      const list = this.picker;
      const field = this.triggerWrap.getRegion();
      const height = list.getHeight();
      const top = list.el.getY();
      const above = top < field.top;
      const wanted = above ? field.top - 4 - height : field.bottom + 4;
      const fits = above ? wanted >= 0 : wanted + height <= innerHeight;
      if (fits) {
        list.el.setY(wanted);
        list.y += wanted - top;
      }
    });
  });
}

/**
 * Some fields look for a partner beside them: Mode switches Verify certificate on and off.
 * Our grid moved it, so look in the whole form too.
 */
function installSiblings() {
  const pairs = [
    ["nextSibling", "next"],
    ["previousSibling", "prev"],
  ] as const;
  for (const [name, short] of pairs) {
    wrap(Ext.Component, name, function (stock, selector?, ...rest) {
      const moved = () =>
        selector &&
        this.up?.("container[cls~=pt-form-grid]") &&
        this.up("inputpanel")?.down(selector);
      return stock(selector, ...rest) ?? (moved() || null);
    });
    Ext.Component.prototype[short] = Ext.Component.prototype[name];
  }
}

export function installFields() {
  installSiblings();
  onCreate(Proxmox.panel.InputPanel, {
    before(panel) {
      if (panel.bodyPadding === 10) {
        panel.bodyPadding = "2 18 0 18";
      }
      arrangeForm(panel);
    },
  });
  installLabels();
  installCheckboxes();
  installFieldContainers();
  installPickers();
  onCreate(Proxmox.form.KVComboBox, {
    before(combo) {
      combo.comboItems = combo.comboItems?.map(
        ([value, text, ...rest]: Choice) => [value, renamed(text), ...rest]
      );
    },
  });
  onCreate(Ext.form.field.File, {
    after(field) {
      field.on("afterrender", () =>
        field.button?.setText(sentence(field.buttonText ?? ""))
      );
    },
  });
  onCreate(Ext.form.FieldSet, {
    before(set) {
      if (typeof set.title === "string") {
        set.title = sentence(withoutColon(set.title));
      }
    },
  });
  onCreate(Ext.form.RadioGroup, {
    before(group) {
      if (group.height === "15px") {
        group.height = undefined;
      }
    },
  });
}
