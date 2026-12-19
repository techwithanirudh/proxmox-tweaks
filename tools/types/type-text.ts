import { classNamed } from "./classes.ts";
import type { Doc, Param } from "./docs.ts";
import { each } from "./source.ts";
import type { Node } from "./source.ts";

const PRIMITIVES: Record<string, string> = {
  "*": "any",
  Array: "any[]",
  Boolean: "boolean",
  Date: "Date",
  Function: "(...args: any[]) => any",
  HTMLElement: "HTMLElement",
  Mixed: "any",
  Number: "number",
  Object: "any",
  RegExp: "RegExp",
  String: "string",
  boolean: "boolean",
  false: "false",
  null: "null",
  number: "number",
  object: "any",
  string: "string",
  true: "true",
  undefined: "undefined",
};
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;

/** Turns Ext's `{String/Ext.Component[]}` into `string | Ext.Component[]`. */
export function typeOf(doc = ""): string {
  const text = doc.trim();
  if (!text || /[{}<>()"'\s]/.test(text.replaceAll(/\s*[/|]\s*/g, "/"))) {
    return "any";
  }
  const parts = text.split(/\s*[/|]\s*/).map((part) => {
    const list = part.match(/(?:\[\])+$/)?.[0] ?? "";
    const base = part.slice(0, part.length - list.length).replace(/\.{3}$/, "");
    const known =
      PRIMITIVES[base] ?? (classNamed(base) ? `${classNamed(base)?.name}` : "");
    const type = known || "any";
    return list && /[ >]/.test(type) ? `(${type})${list}` : type + list;
  });
  if (parts.includes("any")) {
    return "any";
  }
  return [...new Set(parts)]
    .map((part) =>
      parts.length > 1 && part.includes("=>") ? `(${part})` : part
    )
    .join(" | ");
}

export const quoted = (name: string) =>
  IDENTIFIER.test(name) ? name : JSON.stringify(name);

const returnsValue = (fn: Node) => {
  let found = false;
  const look = (node: Node) => {
    found ||= node.type === "ReturnStatement" && !!node.argument;
    if (!/Function/.test(node.type)) {
      each(node, look);
    }
  };
  look(fn.body);
  return found;
};

export function signature(
  fn: Node | undefined,
  doc: Doc | undefined,
  code = ""
) {
  const known = new Map(doc?.params.map((param) => [param.name, param]));
  const params: Param[] = fn
    ? fn.params.map((param: Node) => {
        const name = param.name ?? param.left?.name ?? "options";
        return (
          known.get(name) ?? { name, optional: !doc?.params.length, type: "" }
        );
      })
    : (doc?.params ?? []);
  // The docs often call an argument required when Ext's own code leaves it out.
  let optional = false;
  const list = params.map((param, i) => {
    optional ||= param.optional || i > 0;
    return `${param.name}${optional ? "?" : ""}: ${typeOf(param.type)}`;
  });
  if (!fn || /\barguments\b/.test(code.slice(fn.start, fn.end))) {
    list.push("...rest: any[]");
  }
  const nothing =
    fn?.body.type === "BlockStatement" && !returnsValue(fn) && !doc?.returns;
  return `(${list.join(", ")}): ${doc?.returns ?? (nothing ? "void" : "any")}`;
}

const literalType = ({ regex, value }: Node) => {
  const type = typeof value;
  if (regex) {
    return "RegExp";
  }
  return /string|number|boolean/.test(type) ? type : "any";
};

function callType({ arguments: given, callee }: Node) {
  if (callee.name === "gettext") {
    return "string";
  }
  const creates =
    callee.object?.name === "Ext" && callee.property.name === "create";
  return (creates && classNamed(given[0]?.value)?.name) || "any";
}

/** What a value in the code says about its type. */
export function valueType(value: Node): string {
  switch (value.type) {
    case "Literal": {
      return literalType(value);
    }
    case "UnaryExpression": {
      return value.operator === "!" ? "boolean" : "number";
    }
    case "ArrayExpression": {
      return "any[]";
    }
    case "BinaryExpression": {
      const sides = [valueType(value.left), valueType(value.right)];
      const isText = value.operator === "+" && sides.includes("string");
      return isText ? "string" : "any";
    }
    case "CallExpression": {
      return callType(value);
    }
    default: {
      return "any";
    }
  }
}
