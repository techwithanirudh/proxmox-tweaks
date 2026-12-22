import dots from "@phosphor-icons/core/assets/bold/dots-three-bold.svg?raw";
import book from "@phosphor-icons/core/assets/regular/book-open.svg?raw";
import buildings from "@phosphor-icons/core/assets/regular/buildings.svg?raw";
import caretDown from "@phosphor-icons/core/assets/regular/caret-down.svg?raw";
import caretRight from "@phosphor-icons/core/assets/regular/caret-right.svg?raw";
import caretUpDown from "@phosphor-icons/core/assets/regular/caret-up-down.svg?raw";
import caretUp from "@phosphor-icons/core/assets/regular/caret-up.svg?raw";
import check from "@phosphor-icons/core/assets/regular/check.svg?raw";
import cube from "@phosphor-icons/core/assets/regular/cube.svg?raw";
import database from "@phosphor-icons/core/assets/regular/database.svg?raw";
import desktop from "@phosphor-icons/core/assets/regular/desktop.svg?raw";
import github from "@phosphor-icons/core/assets/regular/github-logo.svg?raw";
import hardDrives from "@phosphor-icons/core/assets/regular/hard-drives.svg?raw";
import search from "@phosphor-icons/core/assets/regular/magnifying-glass.svg?raw";
import plus from "@phosphor-icons/core/assets/regular/plus.svg?raw";
import power from "@phosphor-icons/core/assets/regular/power.svg?raw";
import sliders from "@phosphor-icons/core/assets/regular/sliders-horizontal.svg?raw";
import tag from "@phosphor-icons/core/assets/regular/tag.svg?raw";
import tree from "@phosphor-icons/core/assets/regular/tree-structure.svg?raw";
import user from "@phosphor-icons/core/assets/regular/user.svg?raw";

const ICONS = {
  book,
  buildings,
  caretDown,
  caretRight,
  caretUp,
  caretUpDown,
  check,
  cube,
  database,
  desktop,
  dots,
  github,
  hardDrives,
  plus,
  power,
  search,
  sliders,
  tag,
  tree,
  user,
};

export type IconName = keyof typeof ICONS;

/** A Phosphor icon, drawn in the text color. */
export function Icon({
  name,
  size = 16,
  className = "",
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`lp-i inline-flex shrink-0 [&>svg]:size-full ${className}`}
      style={{ height: size, width: size }}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: Phosphor's own SVG files, bundled at build time
      dangerouslySetInnerHTML={{ __html: ICONS[name] }}
    />
  );
}
