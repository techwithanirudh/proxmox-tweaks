import {
  attempt,
  block,
  esc,
  icon,
  on,
  q,
  strip,
  whenRendered,
} from "../lib/dom.ts";
import { wrap } from "../lib/ext.ts";
import { say, sentence } from "../lib/wording.ts";
import { isShown, press } from "./commands.ts";
import type { Command } from "./commands.ts";
import { openMenu } from "./menu.ts";
import type { MenuItem } from "./menu.ts";
import {
  lookForUpdate,
  newVersion,
  openUpdate,
  watchUpdates,
} from "./update.ts";

const ACCOUNT_ICONS: [icon: string, item: RegExp][] = [
  ["ph:gear-six", /setting/i],
  ["ph:key", /password/i],
  ["ph:shield", /TFA|factor/i],
  ["ph:sun", /theme/i],
  ["ph:translate", /language/i],
  ["ph:sign-out", /log ?out/i],
];

const logo = () =>
  document
    .querySelector(
      "[id^=proxmoxLogoSvg] img, .pwt-logo img, img[src*=proxmox_logo]"
    )
    ?.getAttribute("src");

const square = (attribute: string, label: string, glyph: string) =>
  `<button type="button" class="pt-btn ghost sm square" ${attribute} aria-label="${label}" data-qtip="${label}">${icon(glyph, 12)}</button>`;

function header() {
  const head = block(
    "pt-side-head",
    `<div><img src="${esc(logo())}" alt="Proxmox"><button type="button" class="pt-btn ghost sm square pt-update-button" hidden>${icon("ph:download-simple", 14)}</button><span class="pt-version"></span></div>`,
    { height: 58 }
  );
  const showVersion = () => {
    const version = PVE.VersionInfo?.version ?? "";
    const el = head.el?.dom.querySelector(".pt-version");
    if (el && el.textContent !== version) {
      el.textContent = version;
    }
  };
  whenRendered(head, () => {
    showVersion();
    const button = head.el.dom.querySelector(".pt-update-button");
    on(button, "click", openUpdate);
    attempt("updates", () =>
      watchUpdates(() => {
        const found = newVersion();
        const text = `Proxmox Tweaks ${found} is available`;
        button.hidden = !found;
        button.dataset.qtip = text;
        button.ariaLabel = text;
      })
    );
  });
  Ext.TaskManager.start({ interval: 2000, repeat: 10, run: showVersion });
  return { head, showVersion };
}

function viewSwitch(selector: PVE.form.ViewSelector) {
  const gear = selector.next("button");
  const row = block(
    "pt-side-view",
    `<div><button type="button" class="pt-btn ghost sm" data-view></button>${square("data-gear", "Tree settings", "ph:sliders-horizontal")}</div>`,
    { height: 38 }
  );
  whenRendered(row, () => {
    const button = row.el.dom.querySelector("[data-view]");
    const draw = () => {
      button.innerHTML = `${esc(sentence(selector.getRawValue()))}${icon("ph:caret-up-down", 12)}`;
    };
    draw();
    selector.on("change", draw);
    on(button, "click", () => {
      const views = selector.getStore().getRange();
      openMenu(
        button,
        views.map((view) => ({
          label: sentence(view.get("value")),
          on: view.get("key") === selector.getValue(),
          run: () => {
            selector.select(view);
            selector.fireEvent("select", selector, view);
          },
        })),
        { fill: true }
      );
    });
    on(row.el.dom.querySelector("[data-gear]"), "click", () => press(gear));
  });
  return row;
}

function accountMenu(user?: Ext.button.Button) {
  const items: Command[] = user?.menu ? user.getMenu().items.items : [];
  const entries = items.filter(isShown).map((item, i): MenuItem | "-" => {
    const text = strip(item.text);
    if (item.isXType("menuseparator") || !text) {
      return "-";
    }
    const known =
      ACCOUNT_ICONS.find(([, name]) => name.test(item.text as string)) ??
      ACCOUNT_ICONS[i];
    return {
      icon: known?.[0] ?? "ph:gear-six",
      label: sentence(text),
      run: () => press(item),
    };
  });
  entries.splice(entries.lastIndexOf("-"), 0, "-", {
    icon: "ph:download-simple",
    label: "Update Proxmox Tweaks",
    run: openUpdate,
  });
  return entries;
}

function footer(ws: PVE.StdWorkspace, north: Ext.container.Container) {
  const user = ws.down("#userinfo") ?? Ext.getCmp("userinfo");
  const foot = block(
    "pt-side-foot",
    `<div><button type="button" class="pt-btn ghost sm pt-account"></button>${square("data-docs", "Documentation", "ph:book-open")}</div>`,
    { height: 48 }
  );
  const showAccount = () => {
    const el = foot.el?.dom.querySelector(".pt-account");
    if (el) {
      el.innerHTML = `${icon("ph:user", 14)}<span>${esc(Proxmox.UserName || "")}</span>${icon("ph:caret-up-down", 12)}`;
    }
  };
  whenRendered(foot, () => {
    showAccount();
    const account = foot.el.dom.querySelector(".pt-account");
    on(account, "click", () =>
      openMenu(account, accountMenu(user), { fill: true, side: "top" })
    );
    const [docs] = q("proxmoxHelpButton", north);
    on(foot.el.dom.querySelector("[data-docs]"), "click", () =>
      docs ? press(docs) : open("/pve-docs/", "_blank")
    );
  });
  return { foot, showAccount };
}

function searchBox(search: PVE.form.GlobalSearchField) {
  const box = Ext.create("Ext.container.Container", {
    cls: "pt-side-search",
    height: 58,
    layout: "fit",
    padding: "12 11 10 11",
  });
  box.add(search);
  search.setMargin(0);
  search.maxWidth = undefined;
  search.setEmptyText(say("Quick search…", search.emptyText));
  whenRendered(search, () =>
    search.el.dom.insertAdjacentHTML(
      "afterbegin",
      icon("ph:magnifying-glass", 18, "pt-search-icon")
    )
  );
  return box;
}

export function mountSidebar(
  ws: PVE.StdWorkspace,
  west: Ext.container.Container,
  north: Ext.container.Container
) {
  const search = ws.down("pveGlobalSearchField");
  const selector = ws.down("pveViewSelector");
  const { head, showVersion } = header();
  const { foot, showAccount } = footer(ws, north);
  const views = viewSwitch(selector);
  west.setWidth(260);
  west.addCls("pt-side");
  selector.up("container").hide();
  west.insert(0, [head, searchBox(search), views]);
  west.add(foot);
  ws.down("pveResourceTree").setMargin("0 11 12 11");

  wrap(ws, "updateUserInfo", (stock, ...args) => {
    stock(...args);
    showAccount();
    lookForUpdate();
  });
  wrap(ws, "updateVersionInfo", (stock, ...args) => {
    stock(...args);
    showVersion();
  });
}
