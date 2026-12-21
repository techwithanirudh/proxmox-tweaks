import { writeFileSync } from "node:fs";

import { alternates, classes, classNamed, put } from "./classes.ts";
import type { ClassInfo, Members } from "./classes.ts";

const OUT = "src/scripts/types";

const mixedIn = (info: ClassInfo) => {
  const known = mixed.get(info) ?? collect(info);
  mixed.set(info, known);
  return known;
};
const mixed = new Map<ClassInfo, Members>();

function collect(info: ClassInfo, to: Members = new Map()) {
  for (const [name, member] of info.members) {
    put(to, name, member.text, member.documented);
  }
  for (const other of [info.parent ?? "", ...info.mixins]) {
    const more = classNamed(other);
    if (more && more.name !== "Ext.Base") {
      collect(more, to);
    }
  }
  return to;
}

const inherits = (info: ClassInfo, name: string): boolean => {
  const parent = info.parent && classNamed(info.parent);
  return (
    !!parent &&
    (parent.members.has(name) ||
      parent.mixins.some((mixin) => {
        const other = classNamed(mixin);
        return other && mixedIn(other).has(name);
      }) ||
      inherits(parent, name))
  );
};

const FINDS =
  /^(down|up|child|nextSibling|previousSibling|nextNode|previousNode)$/;

function memberText(name: string, text: string) {
  const takesSelector = /\bselector\b/.test(text);
  if (takesSelector && FINDS.test(name)) {
    return `${name}<S extends string>(selector?: S | Ext.Component, limit?: any): Found<S>;`;
  }
  if (takesSelector && name === "query") {
    return "query<S extends string>(selector?: S): Found<S>[];";
  }
  return /^(getComponent|lookup|lookupReference)$/.test(name)
    ? `${name}(key: string | number): any;`
    : text;
}

const IS_METHOD = /^[\w$"]+[(<]/;

const ownText = (info: ClassInfo, name: string) =>
  info.members.get(name)?.text ??
  info.mixins
    .map((mixin) => classNamed(mixin))
    .map((other) => other && mixedIn(other).get(name)?.text)
    .find(Boolean);

// A subclass must stay assignable to its parent: an override keeps the parent's
// signatures as overloads, and a property keeps the parent's type.
function linesFor(info: ClassInfo, name: string, own = ownText(info, name)) {
  const parent =
    info.name === "Ext.Base"
      ? undefined
      : classNamed(info.parent ?? "Ext.Base");
  const base: string[] = parent ? linesFor(parent, name) : [];
  if (!own || base.includes(own)) {
    return base;
  }
  if (!base.length) {
    return [own];
  }
  return IS_METHOD.test(own) && base.every((line) => IS_METHOD.test(line))
    ? [own, ...base]
    : base;
}

function membersOf(info: ClassInfo) {
  const all: Members = new Map(info.members);
  for (const mixin of info.mixins) {
    const other = classNamed(mixin);
    for (const [name, member] of other ? mixedIn(other) : []) {
      put(all, name, member.text, member.documented);
    }
  }
  return [...all]
    .filter(([name, { documented }]) => documented || !inherits(info, name))
    .filter(([name]) => name !== "constructor")
    .flatMap(([name, { text }]) => [
      ...new Set(
        linesFor(info, name, text).map((line) => memberText(name, line))
      ),
    ])
    .toSorted();
}

function classText(info: ClassInfo) {
  const at = info.name.lastIndexOf(".");
  const space = info.name.slice(0, at);
  const short = info.name.slice(at + 1);
  const parent = info.parent ? classNamed(info.parent) : undefined;
  const lines = membersOf(info);
  if (info.singleton) {
    const type =
      parent && !/^Ext\.Base$/.test(parent.name) ? `${parent.name} & ` : "";
    return { space, text: `const ${short}: ${type}{ ${lines.join(" ")} };` };
  }
  const statics = [...info.statics.values()].map(
    ({ text }) => `static ${text}`
  );
  const base = parent?.name ?? (info.name === "Ext.Base" ? "" : "Ext.Base");
  return {
    space,
    text: `class ${short}${base ? ` extends ${base}` : ""} { ${info.made ? `constructor${info.made}; ` : ""}${[...statics, ...lines].join(" ")} }`,
  };
}

export function write(file: string, infos: ClassInfo[], map: string) {
  const spaces = Map.groupBy(infos.map(classText), ({ space }) => space);
  const others = [...alternates].filter(([, name]) =>
    infos.some((info) => info.name === name)
  );
  for (const [other, name] of others) {
    const at = other.lastIndexOf(".");
    const space = other.slice(0, at);
    const info = classNamed(name);
    if (at > 0 && info && !classes.has(other)) {
      const texts = spaces.get(space) ?? [];
      texts.push({
        space,
        text: info.singleton
          ? `const ${other.slice(at + 1)}: typeof ${name};`
          : `class ${other.slice(at + 1)} extends ${name} {}`,
      });
      spaces.set(space, texts);
    }
  }
  const blocks = [...spaces]
    .filter(([space]) => space)
    .toSorted(([a], [b]) => a.localeCompare(b))
    .map(
      ([space, texts]) =>
        `declare namespace ${space} {\n${texts
          .map(({ text }) => `  ${text}`)
          .toSorted()
          .join("\n")}\n}`
    );
  const widgets = infos
    .flatMap((info) => info.xtypes.map((xtype) => [xtype, info.name]))
    .toSorted(([a], [b]) => a.localeCompare(b))
    .map(([xtype, name]) => `  ${JSON.stringify(xtype)}: ${name};`);
  writeFileSync(
    `${OUT}/${file}`,
    `// Generated by tools/types. Do not edit.\n\n${blocks.join("\n\n")}\n\n/** The class behind each xtype. */\ninterface ${map} {\n${[...new Set(widgets)].join("\n")}\n}\n`
  );
}
