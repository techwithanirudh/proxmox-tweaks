// Chrome files each rule under the class, id or tag at the end of its selector, and tries the
// rules that end in none ("> *", '[id^="pve"]', ":is(.a, .b)") on every element of the page.
// They are a twelfth of the lite style and were three quarters of its work, so this gives each
// such ending the class it always has. The class goes in :where(), which adds no weight.

// What Ext puts straight inside each of these, on every page of Proxmox 9.
const children: Record<string, string[]> = {
  ".x-box-target": [".x-box-item"],
  ".x-grid-view": [
    ".x-grid-item-container",
    ".x-grid-empty",
    ".x-scroller-spacer",
    ".x-tab-guard",
  ],
  ".x-panel-bodyWrap": [".x-docked", ".x-panel-body"],
};
// Panels named by their id, where the parent does not tell.
const panels =
  /^\[id\^="?(?:proxmoxNodeAPT|proxmoxNodeNetworkView|pve[A-Za-z]*(?:Backup|Fencing|Image|Node|Status|Storage|User)View|pveFirewallRules|pveGuestSnapshotTree|pveResourceGrid)/u;

// Splits at the characters of `at` that are outside brackets and quotes.
export const split = (text: string, at: RegExp) => {
  const parts = [""];
  let depth = 0;
  let quote = "";
  for (const letter of text) {
    if (quote) {
      quote = letter === quote ? "" : quote;
    } else if (letter === '"' || letter === "'") {
      quote = letter;
    } else if ("([".includes(letter)) {
      depth += 1;
    } else if (")]".includes(letter)) {
      depth -= 1;
    } else if (!depth && at.test(letter)) {
      parts.push("");
      continue;
    }
    parts[parts.length - 1] += letter;
  }
  return parts;
};

const endOf = (selector: string) => split(selector, /[ >+~]/u).at(-1) ?? "";

// The class, id or tag Chrome can file an ending under.
const nameOf = (end: string) => {
  const plain = end
    .replaceAll(/"[^"]*"/gu, "")
    .replaceAll(/\[[^\]]*\]/gu, "")
    .replace(/:.*$/u, "");
  return plain.match(/[.#][\w-]+/u)?.[0] ?? plain.match(/^[a-z][\w-]*/u)?.[0];
};

const namesOf = (end: string, before: string) => {
  const list = end.match(/^:(?:is|where)\(/u);
  if (list) {
    let depth = 0;
    const close = [...end].findIndex((letter) => {
      depth += Number(letter === "(") - Number(letter === ")");
      return letter === ")" && !depth;
    });
    const options = split(end.slice(list[0].length, close), /,/u);
    const names = options.map((option) => nameOf(endOf(option.trim())));
    if (names.every((name) => name !== undefined)) {
      return options.length > 1 ? [...new Set(names)] : [];
    }
  }
  const parent = />\s*$/u.test(before)
    ? endOf(before.replace(/\s*>\s*$/u, ""))
    : "";
  const known = Object.keys(children).find(
    (name) =>
      nameOf(parent) === name || parent.startsWith(`:is(${name},.x-tree-view)`)
  );
  if (known) {
    return children[known] ?? [];
  }
  return panels.test(end) && parent ? [".x-panel"] : [];
};

const quicken = (selector: string) => {
  const end = endOf(selector);
  const bare = end.replace(/::?(?:before|after|placeholder)$/u, "");
  const pseudo = end.slice(bare.length);
  if (!bare || nameOf(bare) || bare.startsWith(":root")) {
    return [selector];
  }
  const before = selector.slice(0, selector.length - end.length);
  const names = namesOf(bare, before);
  const rest = bare === "*" ? "" : bare;
  return names.length
    ? names.map((name) =>
        /^[a-z]/u.test(rest)
          ? selector
          : `${before}${rest}:where(${name})${pseudo}`
      )
    : [selector];
};

// "a > .b:has(c) d" asks :has() of every .b above a d, wherever it is, and each .b asked is
// styled again with all under it at every change inside. ":is(a > .b):has(c) d" asks only the
// .b it is about, as the browser reads a compound from left to right. A dialog's rules are left
// alone: no other page has a .x-window, which already rules them out.
const placeFirst = (selector: string) => {
  if (!selector.includes(":has(") || selector.startsWith(".x-window")) {
    return selector;
  }
  const steps = split(selector, /[ >+~]/u);
  let at = 0;
  for (const [i, step] of steps.entries()) {
    const has = step.indexOf(":has(");
    if (has !== -1 && i && i < steps.length - 1 && at) {
      // The pseudo-class that holds the :has(), which may be the :not() around it.
      const parts = split(step, /:/u);
      const count = parts.findIndex((part) => /(?:^|:)has\(/u.test(part));
      const start = parts.slice(0, count).join(":").length;
      return start
        ? `:is(${selector.slice(0, at + start)})${selector.slice(at + start)}`
        : selector;
    }
    at += step.length + 1;
  }
  return selector;
};

/** Rewrites the selectors of compiled CSS; everything else stays as it is. */
export const quickSelectors = (css: string) => {
  let out = "";
  let from = 0;
  let frames = 0; // depth inside @keyframes, whose "0%" are not selectors
  for (const { 0: found, index } of css.matchAll(
    /"(?:[^"\\]|\\.)*"|url\([^)]*\)|[{};]/gu
  )) {
    if (!"{};".includes(found)) {
      continue;
    }
    const text = css.slice(from, index);
    const rule = found === "{" && !text.startsWith("@") && !frames;
    out += rule
      ? split(text, /,/u).flatMap(quicken).map(placeFirst).join(",") + found
      : text + found;
    if (found === "{" && (frames || text.startsWith("@keyframes"))) {
      frames += 1;
    } else if (found === "}" && frames) {
      frames -= 1;
    }
    from = index + 1;
  }
  return out + css.slice(from);
};
