"use client";
import type { Resource } from "./data";
import { Icon } from "./icon";
import type { IconName } from "./icon";
import { MenuButton } from "./menu";
import type { Item, MenuEntry } from "./menu";
import { useDemo } from "./state";
import { useToast } from "./toast";

const item = (label: string, icon: IconName, more?: Partial<Item>): Item => ({
  icon,
  key: label,
  label,
  ...more,
});

const STOP = item("Stop", "stop", { danger: true });

const POWER: Partial<Record<Resource["kind"], Item[]>> = {
  lxc: [item("Shutdown", "power"), item("Reboot", "arrowClockwise"), STOP],
  node: [
    item("Reboot", "arrowClockwise"),
    item("Shutdown", "power", { danger: true }),
  ],
  qemu: [
    item("Shutdown", "power"),
    item("Reboot", "arrowClockwise"),
    item("Pause", "pause"),
    item("Hibernate", "moon"),
    item("Reset", "lightning"),
    STOP,
  ],
};

const HELP = item("Help for this page", "book");
const BULK = [
  item("Bulk start", "play"),
  item("Bulk shutdown", "power"),
  item("Bulk suspend", "moon"),
];

const consoles = (first: string) => [
  item(first, "newWindow"),
  item("Open with noVNC", "terminal"),
  item("Open with xterm.js", "terminal"),
];

/** The "…" menu, in the order the script lists it (src/scripts/shell/actions.ts). */
function moreOf({ kind }: Resource): MenuEntry[] {
  if (kind === "root") {
    return [...BULK, "-", HELP];
  }
  if (kind === "node") {
    return [...consoles("Open shell in new window"), ...BULK, "-", HELP];
  }
  if (kind === "lxc" || kind === "qemu") {
    return [
      ...consoles("Open console in new window"),
      item("Clone", "copy"),
      item("Convert to template", "stack"),
      item("Manage HA", "listChecks"),
      item("Edit tags", "tag"),
      "-",
      HELP,
      "-",
      item("Remove", "trash", { danger: true }),
    ];
  }
  return [HELP];
}

const STOPS = new Set(["Shutdown", "Stop", "Hibernate"]);

/** The buttons beside the tabs: Power, or Start on a guest that is off, and the rest behind "…". */
export function Actions({ item: resource }: { item: Resource }) {
  const toast = useToast();
  const { power } = useDemo();
  const { id, kind, name, running } = resource;
  const guest = kind === "lxc" || kind === "qemu";
  const choices = POWER[kind];

  const onPower = (what: string) => {
    if (!guest) {
      toast(`${what} is off in the demo. ${name} keeps running.`);
      return;
    }
    power(id, !STOPS.has(what), what);
    toast(`${name}: ${what.toLowerCase()} done.`);
  };

  return (
    <div className="flex shrink-0 items-center gap-2 max-sm:hidden">
      {guest && !running && (
        <button
          type="button"
          onClick={() => power(id, true)}
          className="lp-btn"
        >
          <Icon name="play" size={14} />
          Start
        </button>
      )}
      {choices && running && (
        <MenuButton
          label="Power"
          items={choices}
          onPick={onPower}
          className="lp-btn"
        >
          <Icon name="power" size={14} />
          Power
          <Icon name="caretDown" size={12} className="dim" />
        </MenuButton>
      )}
      <MenuButton
        label="More actions"
        items={moreOf(resource)}
        onPick={(what) => toast(`${what} is off in the demo.`)}
        iconOnly
        className="lp-btn square"
      >
        <Icon name="dots" size={14} />
      </MenuButton>
    </div>
  );
}
