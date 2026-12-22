import arrowsClockwise from "@phosphor-icons/core/assets/regular/arrows-clockwise.svg?raw";
import bookOpen from "@phosphor-icons/core/assets/regular/book-open.svg?raw";
import downloadSimple from "@phosphor-icons/core/assets/regular/download-simple.svg?raw";
import gearSix from "@phosphor-icons/core/assets/regular/gear-six.svg?raw";
import gitPullRequest from "@phosphor-icons/core/assets/regular/git-pull-request.svg?raw";
import listBullets from "@phosphor-icons/core/assets/regular/list-bullets.svg?raw";
import wrench from "@phosphor-icons/core/assets/regular/wrench.svg?raw";
import type { LoaderPlugin } from "fumadocs-core/source";

const ICONS: Record<string, string> = {
  "arrows-clockwise": arrowsClockwise,
  "book-open": bookOpen,
  "download-simple": downloadSimple,
  "gear-six": gearSix,
  "git-pull-request": gitPullRequest,
  "list-bullets": listBullets,
  wrench,
};

const draw = <N extends { icon?: unknown }>(node: N): N => {
  const svg = typeof node.icon === "string" ? ICONS[node.icon] : undefined;
  if (!svg) {
    return node;
  }
  // biome-ignore lint/security/noDangerouslySetInnerHtml: Phosphor's own SVG files, bundled at build time
  return {
    ...node,
    icon: (
      <span className="pt-icon" dangerouslySetInnerHTML={{ __html: svg }} />
    ),
  };
};

export const phosphorIcons = (): LoaderPlugin => ({
  name: "phosphor-icons",
  transformPageTree: { file: draw, folder: draw, separator: draw },
});

/** The docs sit in one `docs` folder so their URLs start with /docs; list its pages at the sidebar's top level instead. */
export const flattenDocs = (): LoaderPlugin => ({
  name: "flatten-docs",
  transformPageTree: {
    root(node) {
      const [only] = node.children;
      if (node.children.length !== 1 || only?.type !== "folder") {
        return node;
      }
      return {
        ...node,
        children: only.index ? [only.index, ...only.children] : only.children,
      };
    },
  },
});
