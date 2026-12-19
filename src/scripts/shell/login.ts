import { esc, on } from "../lib/dom.ts";
import { onCreate, wrap } from "../lib/ext.ts";
import { say } from "../lib/wording.ts";

const LOGO = "/pwt/images/proxmox_logo.svg";
const OUT = "pt-logged-out";

const welcome = () => {
  const node = window.Proxmox?.NodeName;
  return `<img class="pt-login-logo" src="${LOGO}" alt="Proxmox"><h1>${say("Log in", gettext("Login"))}</h1><p>Virtual Environment${node ? ` on ${esc(node)}` : ""}</p>`;
};

/** Puts Proxmox's own fields in one column, with the button last. */
function arrange(win: any) {
  const [form] = win.items;
  const [user, password, realm, language] = form.items;
  const [save, submit] = form.buttons;
  const { fieldLabel, labelWidth, labelAlign, ...remember } = save;
  Object.assign(win, {
    border: false,
    cls: "pt-login",
    draggable: false,
    header: false,
    items: [
      { html: welcome(), xtype: "component" },
      {
        ...form,
        bodyPadding: 0,
        border: false,
        buttons: undefined,
        fieldDefaults: { allowBlank: false, anchor: "100%", labelAlign: "top" },
        items: [
          user,
          password,
          { ...realm, fieldLabel: gettext("Realm") },
          {
            ...remember,
            boxLabel: say("Remember user name", fieldLabel),
            cls: "pt-check",
          },
          {
            xtype: "button",
            ...submit,
            anchor: "100%",
            cls: "pt-dlg-primary pt-login-go",
          },
          {
            ...language,
            anchor: undefined,
            cls: "pt-login-lang",
            fieldLabel: "",
            hideLabel: true,
            width: 144,
          },
        ],
        layout: "anchor",
      },
    ],
    padding: 24,
    shadow: false,
    width: 384,
  });
}

export function installLogin() {
  onCreate(PVE.window.LoginWindow, {
    after(win) {
      wrap(
        win.down("button[reference=loginButton]"),
        "setText",
        (stock, text) =>
          stock(text === gettext("Login") ? say("Log in", text) : text)
      );
    },
    before(win) {
      arrange(win);
      const { classList } = document.documentElement;
      classList.add(OUT);
      win.on("close", () => classList.remove(OUT));
      win.on("destroy", () => classList.remove(OUT));
      on(window, "resize", () => !win.destroyed && win.center());
    },
  });
}
