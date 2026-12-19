import { $$, make } from "./html.ts";

interface Run {
  prefix: string;
  numbers: number[];
}

/** "<net0 | net1 | … | net31>" becomes "<net0 – net31>". */
function shortenList(type: string) {
  const list = /^<([^<>]+)>$/.exec(type.trim())?.[1].split(" | ") ?? [];
  if (list.length < 10) {
    return type;
  }
  const runs = new Map<string, Run>();
  for (const value of list) {
    const [, prefix = value, number] = /^(\D+)(\d+)$/.exec(value) ?? [];
    const run = runs.get(prefix) ?? { numbers: [], prefix };
    runs.set(prefix, run);
    if (number) {
      run.numbers.push(Number(number));
    }
  }
  const texts = [...runs.values()].flatMap(({ prefix, numbers }) => {
    const sorted = numbers.toSorted((a, b) => a - b);
    const first = sorted[0];
    const last = sorted.at(-1);
    if (first === undefined || last === undefined) {
      return prefix;
    }
    const isWhole = last - first === sorted.length - 1;
    return isWhole && sorted.length > 2
      ? `${prefix}${first} – ${prefix}${last}`
      : sorted.map((number) => prefix + number);
  });
  return `<${texts.join(" | ")}>`;
}

/** "(default = 1)" becomes a badge. */
function dressDefault(option: Element) {
  const value = [...option.children].find((el) => {
    const before = el.previousElementSibling;
    return (
      before?.tagName === "EM" && /^default/.test(before.textContent ?? "")
    );
  });
  const word = value?.previousElementSibling;
  if (!value || !word) {
    return;
  }
  const { previousSibling } = word;
  if (/\(\s*$/.test(previousSibling?.textContent ?? "") && previousSibling) {
    previousSibling.textContent = " ";
  }
  if (value.nextSibling) {
    value.nextSibling.textContent =
      value.nextSibling.textContent?.replace(/^\s*\)/, "") ?? "";
  }
  const badge = make('<span class="pt-default">Default </span>');
  word.replaceWith(badge);
  badge.append(value);
}

function shortenType(type: HTMLElement) {
  const full = type.textContent ?? "";
  const short = shortenList(full);
  if (short !== full) {
    type.title = full;
    type.textContent = short;
  }
}

/** The type of an option and the text before it, or nothing for any other term. */
function partsOf(option: Element) {
  const [name, type] = option.children as any as HTMLElement[];
  const isOption =
    name?.matches(".monospaced") &&
    type?.matches(".monospaced") &&
    !option.firstChild?.textContent?.trim();
  if (!isOption) {
    return;
  }
  const between = name.nextSibling === type ? null : name.nextSibling;
  return /^[:=]?\s*$/.test(between?.textContent ?? "")
    ? { between, type }
    : undefined;
}

/** Options of a command or a file: a name, its type, and often a default. */
export function dressOptions() {
  for (const option of $$("#content dt.hdlist1")) {
    const parts = partsOf(option);
    if (!parts) {
      continue;
    }
    if (parts.between) {
      parts.between.textContent = " ";
    }
    option.classList.add("pt-option");
    option.closest("dl")?.classList.add("pt-options");
    parts.type.classList.add("pt-type");
    shortenType(parts.type);
    dressDefault(option);
  }
}
