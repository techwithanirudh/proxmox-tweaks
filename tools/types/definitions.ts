import { readFileSync } from "node:fs";

import { parse } from "acorn";
import type { Comment } from "acorn";

import { alternates, classes, classNamed, put } from "./classes.ts";
import type { Members } from "./classes.ts";
import { readDoc } from "./docs.ts";
import { addConfigs, addDoc, addMembers } from "./members.ts";
import { each, keyOf, objectIn, stringsOf, valueOf } from "./source.ts";
import type { Node, Source } from "./source.ts";
import { signature } from "./type-text.ts";

interface Definition {
  name: string;
  object: Node;
  start: number;
  source: Source;
  /** Short names for methods, such as `on` for `addListener`. */
  aliases: Record<string, string>;
}

const isCallTo = (node: Node, object: string, method: string) =>
  node.type === "CallExpression" &&
  node.callee.object?.name === object &&
  node.callee.property.name === method;

function aliasesIn(node: Node | undefined, found: Record<string, string> = {}) {
  if (node?.callee?.property?.name === "createAlias") {
    for (const property of node.arguments[0].properties ?? []) {
      found[keyOf(property)] = property.value.value;
    }
  }
  if (node) {
    each(node, (child) => aliasesIn(child, found));
  }
  return found;
}

export function definitionsIn(path: string) {
  const text = readFileSync(path, "utf8");
  const comments: Comment[] = [];
  const program = parse(text, { ecmaVersion: "latest", onComment: comments });
  const source = {
    comments: comments.filter(({ value }) => value.startsWith("*")),
    text,
  };
  const found: Definition[] = [];
  const look = (node: Node) => {
    const { start } = node;
    if (isCallTo(node, "Ext", "define")) {
      const [name, body, after] = node.arguments;
      const object = objectIn(body);
      if (typeof name.value === "string" && object) {
        const aliases = aliasesIn(after);
        found.push({ aliases, name: name.value, object, source, start });
      }
    } else if (isCallTo(node, "Base", "addMembers")) {
      const [object] = node.arguments;
      found.push({ aliases: {}, name: "Ext.Base", object, source, start });
    }
    each(node, look);
  };
  look(program);
  return found;
}

/** Names first, so a type can mention a class that comes later. */
export function register({ name, object }: Definition) {
  const alias = [
    ...stringsOf(object, "alias"),
    ...stringsOf(object, "xtype").map((xtype) => `widget.${xtype}`),
  ];
  classes.set(name, {
    members: new Map(),
    mixins: stringsOf(object, "mixins"),
    name,
    parent: stringsOf(object, "extend")[0],
    singleton: valueOf(object, "singleton")?.value === true,
    statics: new Map(),
    xtypes: alias
      .filter((text) => text.startsWith("widget."))
      .map((text) => text.slice("widget.".length)),
  });
  for (const other of stringsOf(object, "alternateClassName")) {
    alternates.set(other, name);
  }
}

const NOT_MEMBERS = new Set([
  "alias",
  "alternateClassName",
  "cachedConfig",
  "config",
  "constructor",
  "eventedConfig",
  "extend",
  "inheritableStatics",
  "mixins",
  "override",
  "privates",
  "requires",
  "singleton",
  "statics",
  "uses",
  "utilities",
]);

/** Settings that only the comment above a class describes. */
function addDocsAbove(start: number, source: Source, to: Members) {
  const above = source.comments.findLast(({ end }) => end <= start);
  if (above && !source.text.slice(above.end, start).trim()) {
    for (const part of above.value.split(/^(?=\s*\*\s*@cfg)/m).slice(1)) {
      addDoc(readDoc(part), to);
    }
  }
}

function addAliases(aliases: Record<string, string>, to: Members) {
  for (const [short, long] of Object.entries(aliases)) {
    const { text = "", documented = false } = to.get(long) ?? {};
    if (text) {
      to.set(short, { documented, text: short + text.slice(long.length) });
    }
  }
}

export function fill({ aliases, name, object, start, source }: Definition) {
  const target = classNamed(stringsOf(object, "override")[0] ?? name);
  if (!target) {
    return;
  }
  const { members, statics } = target;
  const assigned: Members = new Map();
  const nested = (...keys: string[]) =>
    keys.flatMap((key) => objectIn(valueOf(object, key)) ?? []);
  for (const configs of nested("config", "cachedConfig", "eventedConfig")) {
    addConfigs(configs, source, members);
  }
  addDocsAbove(start, source, members);
  for (const part of [object, ...nested("privates", "utilities")]) {
    addMembers(part, source, members, assigned);
  }
  for (const part of nested("statics", "inheritableStatics")) {
    addMembers(part, source, statics, new Map());
  }
  for (const [key, member] of assigned) {
    put(members, key, member.text, false);
  }
  addAliases(aliases, members);
  const made = valueOf(object, "constructor");
  if (made?.params) {
    target.made = signature(made, undefined, source.text).replace(/: \w+$/, "");
  }
  for (const key of NOT_MEMBERS) {
    if (members.get(key) && !members.get(key)?.documented) {
      members.delete(key);
    }
  }
}
