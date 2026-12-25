import dots from "@phosphor-icons/core/assets/bold/dots-three-bold.svg?raw";
import warning from "@phosphor-icons/core/assets/fill/warning-fill.svg?raw";
import archive from "@phosphor-icons/core/assets/regular/archive.svg?raw";
import arrowClockwise from "@phosphor-icons/core/assets/regular/arrow-clockwise.svg?raw";
import reset from "@phosphor-icons/core/assets/regular/arrow-counter-clockwise.svg?raw";
import newWindow from "@phosphor-icons/core/assets/regular/arrow-square-out.svg?raw";
import arrowsLeftRight from "@phosphor-icons/core/assets/regular/arrows-left-right.svg?raw";
import book from "@phosphor-icons/core/assets/regular/book-open.svg?raw";
import buildings from "@phosphor-icons/core/assets/regular/buildings.svg?raw";
import calendar from "@phosphor-icons/core/assets/regular/calendar-blank.svg?raw";
import camera from "@phosphor-icons/core/assets/regular/camera.svg?raw";
import caretDown from "@phosphor-icons/core/assets/regular/caret-down.svg?raw";
import caretRight from "@phosphor-icons/core/assets/regular/caret-right.svg?raw";
import caretUpDown from "@phosphor-icons/core/assets/regular/caret-up-down.svg?raw";
import caretUp from "@phosphor-icons/core/assets/regular/caret-up.svg?raw";
import ok from "@phosphor-icons/core/assets/regular/check-circle.svg?raw";
import check from "@phosphor-icons/core/assets/regular/check.svg?raw";
import cloudDown from "@phosphor-icons/core/assets/regular/cloud-arrow-down.svg?raw";
import cloud from "@phosphor-icons/core/assets/regular/cloud.svg?raw";
import copy from "@phosphor-icons/core/assets/regular/copy.svg?raw";
import cpu from "@phosphor-icons/core/assets/regular/cpu.svg?raw";
import cube from "@phosphor-icons/core/assets/regular/cube.svg?raw";
import database from "@phosphor-icons/core/assets/regular/database.svg?raw";
import desktop from "@phosphor-icons/core/assets/regular/desktop.svg?raw";
import download from "@phosphor-icons/core/assets/regular/download-simple.svg?raw";
import file from "@phosphor-icons/core/assets/regular/file.svg?raw";
import folder from "@phosphor-icons/core/assets/regular/folder.svg?raw";
import gearSix from "@phosphor-icons/core/assets/regular/gear-six.svg?raw";
import github from "@phosphor-icons/core/assets/regular/github-logo.svg?raw";
import graph from "@phosphor-icons/core/assets/regular/graph.svg?raw";
import hardDrive from "@phosphor-icons/core/assets/regular/hard-drive.svg?raw";
import hardDrives from "@phosphor-icons/core/assets/regular/hard-drives.svg?raw";
import key from "@phosphor-icons/core/assets/regular/key.svg?raw";
import layout from "@phosphor-icons/core/assets/regular/layout.svg?raw";
import lightning from "@phosphor-icons/core/assets/regular/lightning.svg?raw";
import listChecks from "@phosphor-icons/core/assets/regular/list-checks.svg?raw";
import search from "@phosphor-icons/core/assets/regular/magnifying-glass.svg?raw";
import moon from "@phosphor-icons/core/assets/regular/moon.svg?raw";
import pause from "@phosphor-icons/core/assets/regular/pause.svg?raw";
import pencil from "@phosphor-icons/core/assets/regular/pencil-simple.svg?raw";
import play from "@phosphor-icons/core/assets/regular/play.svg?raw";
import addBox from "@phosphor-icons/core/assets/regular/plus-square.svg?raw";
import plus from "@phosphor-icons/core/assets/regular/plus.svg?raw";
import power from "@phosphor-icons/core/assets/regular/power.svg?raw";
import question from "@phosphor-icons/core/assets/regular/question.svg?raw";
import shield from "@phosphor-icons/core/assets/regular/shield.svg?raw";
import sliders from "@phosphor-icons/core/assets/regular/sliders-horizontal.svg?raw";
import stack from "@phosphor-icons/core/assets/regular/stack.svg?raw";
import stop from "@phosphor-icons/core/assets/regular/stop.svg?raw";
import tag from "@phosphor-icons/core/assets/regular/tag.svg?raw";
import terminal from "@phosphor-icons/core/assets/regular/terminal-window.svg?raw";
import trash from "@phosphor-icons/core/assets/regular/trash.svg?raw";
import tray from "@phosphor-icons/core/assets/regular/tray.svg?raw";
import tree from "@phosphor-icons/core/assets/regular/tree-structure.svg?raw";
import usb from "@phosphor-icons/core/assets/regular/usb.svg?raw";
import user from "@phosphor-icons/core/assets/regular/user.svg?raw";
import x from "@phosphor-icons/core/assets/regular/x.svg?raw";

const ICONS = {
  addBox,
  archive,
  arrowClockwise,
  arrowsLeftRight,
  book,
  buildings,
  calendar,
  camera,
  caretDown,
  caretRight,
  caretUp,
  caretUpDown,
  check,
  cloud,
  cloudDown,
  copy,
  cpu,
  cube,
  database,
  desktop,
  dots,
  download,
  file,
  folder,
  gearSix,
  github,
  graph,
  hardDrive,
  hardDrives,
  key,
  layout,
  lightning,
  listChecks,
  moon,
  newWindow,
  ok,
  pause,
  pencil,
  play,
  plus,
  power,
  question,
  reset,
  search,
  shield,
  sliders,
  stack,
  stop,
  tag,
  terminal,
  trash,
  tray,
  tree,
  treeStructure: tree,
  usb,
  user,
  warning,
  x,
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
