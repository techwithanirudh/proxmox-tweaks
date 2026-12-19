import { put } from "./classes.ts";
import type { Members } from "./classes.ts";
import { docsBetween } from "./docs.ts";
import type { Doc } from "./docs.ts";
import { each, keyOf } from "./source.ts";
import type { Node, Source } from "./source.ts";
import { quoted, signature, typeOf, valueType } from "./type-text.ts";

const capital = (name: string) => name[0].toUpperCase() + name.slice(1);

export function addDoc(doc: Doc, to: Members) {
  // A name with a dot describes a part of another one.
  if (!doc.name || doc.name.includes(".")) {
    return;
  }
  const typed = !!(doc.type || doc.params.length || doc.returns);
  if (doc.kind === "cfg") {
    put(to, doc.name, `${quoted(doc.name)}?: ${typeOf(doc.type)};`, typed);
  } else if (doc.kind === "property") {
    put(to, doc.name, `${quoted(doc.name)}: ${typeOf(doc.type)};`, typed);
  } else if (doc.kind === "method") {
    put(
      to,
      doc.name,
      `${quoted(doc.name)}${signature(undefined, doc)};`,
      typed
    );
  }
}

/** Things Proxmox's code only sets while it runs: `me.store = Ext.create(…)`. */
function addAssigned(node: Node, to: Members) {
  const { left, right } = node;
  if (
    node.type === "AssignmentExpression" &&
    left.type === "MemberExpression" &&
    !left.computed &&
    (left.object.type === "ThisExpression" || left.object.name === "me")
  ) {
    const type = valueType(right);
    const { name } = left.property;
    put(
      to,
      name,
      `${quoted(name)}: ${type.includes(".") ? type : "any"};`,
      false
    );
  }
  each(node, (child) => addAssigned(child, to));
}

/** The comment right above a member describes it, unless it names another one. */
const ownDoc = (docs: Doc[], name: string) => {
  const last = docs.at(-1);
  const isOwn =
    last && (!last.name || last.name === name) && last.kind !== "event";
  return isOwn ? last : undefined;
};

function propertyType(value: Node, own: Doc | undefined) {
  if (own?.type) {
    return typeOf(own.type);
  }
  return value.property?.name === "emptyFn"
    ? "(...args: any[]) => any"
    : valueType(value);
}

export function addMembers(
  object: Node,
  source: Source,
  to: Members,
  assigned: Members
) {
  let from = object.start;
  for (const property of object.properties as Node[]) {
    const docs = docsBetween(from, property.start, source);
    from = property.end;
    const name = keyOf(property);
    const own = ownDoc(docs, name);
    for (const doc of docs) {
      if (doc !== own || doc.name) {
        addDoc(doc, to);
      }
    }
    const { value } = property;
    if (!name || !value) {
      continue;
    }
    if (/Function/.test(value.type)) {
      const text = `${quoted(name)}${signature(value, own, source.text)};`;
      put(to, name, text, !!(own?.params.length || own?.returns));
      addAssigned(value, assigned);
    } else {
      const mark = own?.kind === "cfg" ? "?" : "";
      const text = `${quoted(name)}${mark}: ${propertyType(value, own)};`;
      put(to, name, text, !!own?.type);
    }
  }
  for (const doc of docsBetween(from, object.end, source)) {
    addDoc(doc, to);
  }
}

/** Ext writes `getTitle` and `setTitle` for `config: { title: … }`. */
export function addConfigs(object: Node, source: Source, to: Members) {
  const configs: Members = new Map();
  addMembers(object, source, configs, new Map());
  for (const [name, member] of configs) {
    const type = member.documented
      ? member.text.replace(/^[^:]+: /, "").replace(/;$/, "")
      : "any";
    const value = /^\(/.test(type) || member.text.includes("):") ? "any" : type;
    put(to, name, `${quoted(name)}?: ${value};`, member.documented);
    put(to, `get${capital(name)}`, `get${capital(name)}(): ${value};`, false);
    put(
      to,
      `set${capital(name)}`,
      `set${capital(name)}(value?: ${value}): any;`,
      false
    );
  }
}
