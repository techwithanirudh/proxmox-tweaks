"use client";
import { Icon } from "./icon";
import { MenuButton, Select } from "./menu";
import type { MenuEntry } from "./menu";
import type { Tool } from "./pagedata";
import { Segmented } from "./segmented";
import { useToast } from "./toast";

/** What the bar's fields hold. */
export interface Filters {
  query: string;
  segment: string;
  checked: boolean;
}

/** Buttons that stay off while a row is chosen: they need something the demo has no use for. */
const NEEDS_MORE =
  /^(Revert|Save|Apply|Arm HA|Take snapshot|Clear filter|Join information|Node maintenance|Delete custom|Regenerate image|Create$|Order cert)/;

/** Reads a menu label: "~" at its end turns it off, "!" marks one that removes something. */
export const entryOf = (label: string, ready: boolean): MenuEntry => {
  if (label === "-") {
    return "-";
  }
  const name = label.replace(/[~!]+$/, "");
  return {
    danger: label.includes("!"),
    key: name,
    label: name,
    off: label.includes("~") && !ready,
  };
};

function ToolButton({
  tool,
  ready,
  onPress,
}: {
  tool: Tool;
  ready: boolean;
  onPress: (name: string) => void;
}) {
  const name = tool.t ?? "";
  const off = Boolean(tool.off) && (!ready || NEEDS_MORE.test(name));
  const look = `lp-btn ${tool.danger ? "danger" : ""}`;
  if (!tool.menu || off) {
    return (
      <button
        type="button"
        disabled={off}
        onClick={() => onPress(name)}
        className={look}
      >
        {name}
        {tool.menu && <Icon name="caretDown" size={12} className="dim" />}
      </button>
    );
  }
  return (
    <MenuButton
      label={name}
      iconOnly={Boolean(tool.more)}
      items={tool.menu.map((label) => entryOf(label, ready))}
      onPick={onPress}
      className={`${look} ${tool.more ? "square" : ""}`}
    >
      {tool.more ? (
        <Icon name="dots" size={14} />
      ) : (
        <>
          {name}
          <Icon name="caretDown" size={12} className="dim" />
        </>
      )}
    </MenuButton>
  );
}

function ToolView({
  tool,
  ready,
  filters,
  onFilter,
  onPress,
}: {
  tool: Tool;
  ready: boolean;
  filters: Filters;
  onFilter: (change: Partial<Filters>) => void;
  onPress: (name: string) => void;
}) {
  if (tool.find) {
    return (
      <label className="lp-field w-56 max-sm:w-full">
        <Icon name="search" />
        <input
          type="search"
          aria-label={tool.find}
          placeholder={tool.find}
          value={filters.query}
          onChange={(event) => onFilter({ query: event.target.value })}
        />
      </label>
    );
  }
  if (tool.seg) {
    return (
      <Segmented
        label="Show"
        options={tool.seg}
        value={filters.segment || (tool.seg[0] ?? "")}
        onChange={(segment) => onFilter({ segment })}
        size="md"
      />
    );
  }
  if (tool.check) {
    return (
      <label className="flex cursor-pointer items-center gap-2 pr-1 text-sm">
        <input
          type="checkbox"
          checked={filters.checked}
          onChange={() => onFilter({ checked: !filters.checked })}
          className="peer sr-only"
        />
        <span className="lp-check">
          <Icon name="check" size={12} />
        </span>
        {tool.check}
      </label>
    );
  }
  if (tool.field) {
    return (
      <label className="lp-field w-[207px]">
        <input type="text" aria-label={tool.field} placeholder={tool.field} />
        {tool.field !== "Package names" && (
          <Icon name="calendar" className="mr-3 ml-0!" />
        )}
      </label>
    );
  }
  if (tool.pick) {
    return (
      <Select
        label="Storage"
        options={[tool.pick]}
        value={tool.pick}
        onChange={() => {}}
      />
    );
  }
  if (tool.note) {
    return (
      <span className="text-[13px] leading-[18px] text-(--subtle)">
        {tool.note}
      </span>
    );
  }
  return <ToolButton tool={tool} ready={ready} onPress={onPress} />;
}

/** The buttons and fields of a page bar. They come alive once a row is chosen, as Proxmox's do. */
export function Tools({
  tools,
  onPress,
  ...rest
}: {
  tools: Tool[];
  ready: boolean;
  filters: Filters;
  onFilter: (change: Partial<Filters>) => void;
  onPress?: (name: string) => boolean;
}) {
  const toast = useToast();
  return tools.map((tool, i) => (
    <ToolView
      key={tool.t ?? i}
      tool={tool}
      onPress={(name) => {
        if (!onPress?.(name)) {
          toast(`${name} is off in the demo.`);
        }
      }}
      {...rest}
    />
  ));
}
