// Firefox answers every :has() again at each change to the page, one rule at a time. Thousands of
// rules of the lite style ask the same few hundred things, and Firefox froze for ten seconds and
// more. So the build has each thing asked once. "a:has(b) c{…}" becomes "a:has(b){--has-1:1}",
// which all inside that a inherits, and "@container style(--has-1:1){a c{…}}". The a keeps the
// weight of the question it no longer asks, and the rules keep their order.
import { split } from "./lite-selectors.ts";

// There is one of these, or none sits inside another, and so with what is at a set depth in it.
const single = /^(?:\.x-window(?![\w-])|\.x-viewport|#content|body)/u;

// How much a selector weighs: its ids, its classes and its tags.
type Weight = [ids: number, classes: number, tags: number];
const heavier = (a: Weight, b: Weight) =>
  a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

const closing = (text: string, from: number) => {
  let depth = 0;
  for (let i = from; i < text.length; i += 1) {
    depth += Number(text[i] === "(") - Number(text[i] === ")");
    if (!depth) {
      return i;
    }
  }
  throw new Error(`Unclosed: ${text}`);
};

const weigh = (selector: string): Weight => {
  const part =
    /[#.][\w-]+|\[[^\]]*\]|::?[\w-]+(?<open>\()?|(?<tag>[a-z][\w-]*)|./giu;
  const weight: Weight = [0, 0, 0];
  for (let found = part.exec(selector); found; found = part.exec(selector)) {
    const [text] = found;
    if (found.groups?.open) {
      const end = closing(selector, part.lastIndex - 1);
      if (/^:(?:is|not|has)\(/u.test(text)) {
        const inside = split(selector.slice(part.lastIndex, end), /,/u);
        const top = inside.map(weigh).toSorted(heavier).at(-1) ?? [0, 0, 0];
        weight[0] += top[0];
        weight[1] += top[1];
        weight[2] += top[2];
      } else if (text !== ":where(") {
        weight[1] += 1;
      }
      part.lastIndex = end + 1;
    } else if (text.startsWith("#")) {
      weight[0] += 1;
    } else if (text.startsWith("::") || found.groups?.tag) {
      weight[2] += 1;
    } else if (/^[.[:]/u.test(text)) {
      weight[1] += 1;
    }
  }
  return weight;
};

// A step of a selector without what it asks: names that nothing has make up the weight.
const unasked = (step: string) => {
  const [base = "", ...parts] = split(step, /:/u);
  const asks = (part: string) => /(?:^|:)has\(/u.test(part);
  if (!parts.some(asks)) {
    return step;
  }
  const [ids, classes, tags] = weigh(`:${parts.filter(asks).join(":")}`);
  const names = `${tags ? "_" : ""}${"#_".repeat(ids)}${"._".repeat(classes)}`;
  return [
    base,
    ...parts.filter((part) => !asks(part)),
    ...(names ? [`not(${names})`] : []),
    ...Array.from({ length: Math.max(0, tags - 1) }, () => "not(_)"),
  ].join(":");
};

// Who may go by the answer: all inside the part that asks, its children down to the one the
// selector is about, or nobody. Children need each such part to say no for itself too, as they
// may sit inside another, and nothing between may be such a part.
const reach = (asked: string, rest: string) => {
  const alone = single.test(asked) && split(asked, /[ +~]/u).length === 1;
  if (rest.startsWith(" ") || (rest.startsWith(">") && alone)) {
    return "all";
  }
  if (!rest.startsWith(">")) {
    return "nobody";
  }
  let last = split(asked, /[ >+~]/u).at(-1) ?? "";
  while (/\([^()]*\)/u.test(last)) {
    last = last.replaceAll(/\([^()]*\)/gu, "");
  }
  const own = last.match(/[.#][\w-]+/u)?.[0];
  const between = split(rest.slice(1), /[ >+~]/u).slice(0, -1);
  // A table on a page holds no other, so there it may be any part inside.
  const deep = own === ".x-grid" && !asked.includes(".x-window");
  return own &&
    (deep || split(rest, /[ +~]/u).length === 1) &&
    between.every(
      (step) => (deep || step.startsWith(".")) && !step.includes(own)
    )
    ? "children"
    : "nobody";
};

// The rules of compiled CSS, and what stands between them.
function* pieces(css: string) {
  let from = 0;
  let selectors: string[] | undefined;
  let frames = 0; // depth inside @keyframes, whose "0%" are not selectors
  for (const { 0: found, index } of css.matchAll(
    /"(?:[^"\\]|\\.)*"|url\([^)]*\)|[{};]/gu
  )) {
    if (!"{};".includes(found) || (selectors && found === ";")) {
      continue;
    }
    const text = css.slice(from, index);
    from = index + 1;
    if (selectors) {
      yield { selectors, text };
      selectors = undefined;
    } else if (found === "{" && !text.startsWith("@") && !frames) {
      selectors = split(text, /,/u);
    } else {
      yield { text: text + found };
      if (found === "{" && (frames || text.startsWith("@keyframes"))) {
        frames += 1;
      } else if (found === "}" && frames) {
        frames -= 1;
      }
    }
  }
  yield { text: css.slice(from) };
}

/** Moves each :has() that many rules of compiled CSS share into a rule of its own. */
export const askOnce = (css: string) => {
  const names = new Map<string, { name: string; asked: string; no?: string }>();
  // The selector as it is, or without its last question that holds what follows, and that name.
  const once = (selector: string) => {
    let at = 0;
    let end = 0;
    let kept = "";
    let before = "";
    for (const step of split(selector, /[ >+~]/u)) {
      at += step.length;
      const next = selector[at] ?? "";
      before += unasked(step);
      if (
        step.includes(":has(") &&
        reach(selector.slice(0, at), selector.slice(at)) !== "nobody"
      ) {
        end = at;
        kept = before;
      }
      before += next;
      at += 1;
    }
    if (!end) {
      return { name: "", selector };
    }
    const asked = selector.slice(0, end);
    const children = reach(asked, selector.slice(end)) === "children";
    const key = asked + (children ? ">" : "");
    const { name } = names.get(key) ?? { name: `--has-${names.size + 1}` };
    names.set(key, { name, asked, no: children ? kept : undefined });
    return { name, selector: kept + selector.slice(end) };
  };

  let out = "";
  let container = "";
  const enter = (name: string) => {
    if (name !== container) {
      out += container && "}";
      out += name && `@container style(${name}:1){`;
      container = name;
    }
  };
  const write = (selectors: string[], body: string) => {
    const groups: { name: string; selectors: string[] }[] = [];
    for (const { name, selector } of selectors.map(once)) {
      const last = groups.at(-1);
      if (last?.name === name) {
        last.selectors.push(selector);
      } else {
        groups.push({ name, selectors: [selector] });
      }
    }
    for (const group of groups) {
      enter(group.name);
      out += `${group.selectors.join(",")}{${body}}`;
    }
  };

  for (const piece of pieces(css)) {
    if (piece.selectors) {
      write(piece.selectors, piece.text);
    } else {
      enter("");
      out += piece.text;
    }
  }
  enter("");
  const rules = out;

  // What is asked may itself follow a question.
  out = "";
  for (const { name, asked, no } of names.values()) {
    if (no) {
      write([no], `${name}:0`);
    }
    write([asked], `${name}:1`);
  }
  enter("");
  return out + rules;
};
