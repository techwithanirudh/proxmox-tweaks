import { icon, q } from "../lib/dom.ts";
import { isGuest } from "../lib/resources.ts";
import type { Resource } from "../lib/resources.ts";
import { say, sentence } from "../lib/wording.ts";
import { editTags } from "../tags/editor.ts";
import { button } from "./button.ts";
import { isShown, menuItems, press, textOf } from "./commands.ts";
import type { Command } from "./commands.ts";
import { openMenu } from "./menu.ts";
import type { MenuItem } from "./menu.ts";

const POWER = [
  { glyph: "ph:play", names: ["Start", "Resume"] },
  { glyph: "ph:power", names: ["Shutdown"] },
  { glyph: "ph:arrow-clockwise", names: ["Reboot"] },
  { glyph: "ph:pause", names: ["Pause"] },
  { glyph: "ph:moon", names: ["Hibernate", "Suspend"] },
  { glyph: "ph:lightning", names: ["Reset"] },
  { glyph: "ph:stop", names: ["Stop"] },
];
const SHUTDOWN = 1;
const STOP = 6;

const MORE: [glyph: string, name: RegExp][] = [
  ["ph:play", /^bulk start/i],
  ["ph:power", /^bulk shut/i],
  ["ph:moon", /^bulk suspend/i],
  ["ph:paper-plane-tilt", /^bulk migrate/i],
  ["ph:copy", /clone/i],
  ["ph:stack", /template/i],
  ["ph:list-checks", /HA|bulk/],
  ["ph:paper-plane-tilt", /migrate/i],
  ["ph:trash", /remove|destroy/i],
  ["ph:terminal-window", /console|shell|xterm|vnc|spice/i],
];

const powerRank = ({ text }: Command) =>
  POWER.findIndex(({ names }) =>
    names.some((name) => name === text || gettext(name) === text)
  );

const toItem = (c: Command): MenuItem => ({
  icon:
    MORE.find(([, name]) => name.test(c.text as string))?.[0] ??
    "ph:arrow-square-out",
  label: sentence(textOf(c)),
  off: c.disabled,
  run: () => press(c),
});

function consoleItems(c: Command, onNode: boolean): MenuItem[] {
  return [
    {
      icon: "ph:arrow-square-out",
      label: say(
        onNode ? "Open shell in new window" : "Open console in new window",
        textOf(c)
      ),
      off: c.disabled,
      run: () => press(c),
    },
    ...menuItems(c)
      .filter((item) => !item.disabled)
      .map((item) => ({
        icon: "ph:terminal-window",
        label: say(`Open with ${textOf(item)}`, textOf(item)),
        run: () => press(item),
      })),
  ];
}

const buttonsOf = (bar: Ext.toolbar.Toolbar) =>
  q("button", bar).filter((b) => b.text && isShown(b));

function powerActions(bar: Ext.toolbar.Toolbar, data: Resource) {
  // Proxmox leaves Reboot and Stop enabled on a stopped guest.
  const stopped =
    isGuest(data) &&
    PVE.data.ResourceStore.getById(data.id)?.data.status === "stopped";
  return buttonsOf(bar)
    .flatMap((b) => (powerRank(b) < 0 ? [] : [b, ...menuItems(b)]))
    .filter((c) => powerRank(c) >= 0 && !c.disabled)
    .filter((c) => !(stopped && powerRank(c) > 0))
    .sort((a, b) => powerRank(a) - powerRank(b));
}

function powerItems(bar: Ext.toolbar.Toolbar, data: Resource): MenuItem[] {
  const onNode = data.type === "node";
  const actions = powerActions(bar, data);
  const last = onNode ? SHUTDOWN : STOP;
  return (onNode ? actions.toReversed() : actions).map((action) => ({
    danger: powerRank(action) === last,
    icon: POWER[powerRank(action)].glyph,
    label: sentence(textOf(action)),
    run: () => press(action),
  }));
}

function moreItems(
  b: Command,
  anchor: HTMLElement,
  onNode: boolean
): MenuItem[] {
  const children = menuItems(b);
  if (b.isXType("pveConsoleButton")) {
    return consoleItems(b, onNode);
  }
  if (!children.length) {
    return [toItem(b)];
  }
  if (!b.handler && /bulk/i.test(b.iconCls + b.text)) {
    return [
      {
        icon: "ph:list-checks",
        label: sentence(textOf(b)),
        run: () => openMenu(anchor, children.map(toItem), { align: "end" }),
      },
    ];
  }
  return children.map((child) => ({
    ...toItem(child),
    danger: /trash/.test(child.iconCls),
  }));
}

function openMore(
  anchor: HTMLElement,
  panel: PVE.panel.Config,
  bar: Ext.toolbar.Toolbar
) {
  const all = buttonsOf(bar)
    .filter((b) => powerRank(b) < 0 && !b.isXType("proxmoxHelpButton"))
    .flatMap((b) =>
      moreItems(b, anchor, panel.pveSelNode.data.type === "node")
    );
  const items: (MenuItem | "-")[] = all.filter((item) => !item.danger);
  const tags = bar.down("pveTagEditContainer");
  if (tags) {
    items.push({
      icon: "ph:tag",
      label: say("Edit tags", gettext("Tags")),
      run: () => editTags(tags),
    });
  }
  const help = panel.helpButton;
  if (help?.onlineHelp !== undefined) {
    items.push("-", {
      icon: "ph:book-open",
      label: say("Help for this page", gettext("Help")),
      run: () => press(help),
    });
  }
  const removal = all.filter((item) => item.danger);
  openMenu(anchor, [...items, "-", ...removal], { align: "end" });
}

function powerButton(power: Command[]) {
  if (!power.length) {
    return "";
  }
  return power.length === 1 && powerRank(power[0]) === 0
    ? button("pt-start", sentence(textOf(power[0])), { glyph: "ph:play" })
    : button("pt-power", say("Power", gettext("Shutdown")), {
        caret: true,
        glyph: "ph:power",
      });
}

export function actionButtons(
  el: HTMLElement,
  panel: PVE.panel.Config,
  bar: Ext.toolbar.Toolbar
) {
  const { data } = panel.pveSelNode;
  let drawn: string | undefined;
  return () => {
    const power = powerActions(bar, data);
    const key = power.map((action) => action.text).join(",");
    if (key === drawn) {
      return;
    }
    drawn = key;
    const held = el.querySelector<HTMLButtonElement>(".pt-start, .pt-power");
    if (held && !power.length) {
      held.disabled = true;
      return;
    }
    el.innerHTML = `${powerButton(power)}<button type="button" class="pt-btn square pt-more" aria-label="More actions" data-qtip="More actions">${icon("ph:dots-three-bold", 14)}</button>`;
    const open = (selector: string, run: (anchor: HTMLElement) => void) => {
      const opener = el.querySelector<HTMLElement>(selector);
      opener?.addEventListener("click", () => run(opener));
    };
    open(".pt-start", () => press(power[0]));
    open(".pt-power", (anchor) =>
      openMenu(anchor, powerItems(bar, data), { align: "end" })
    );
    open(".pt-more", (anchor) => openMore(anchor, panel, bar));
  };
}
