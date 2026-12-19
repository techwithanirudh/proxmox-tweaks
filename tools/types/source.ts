import type { Comment, Node as AcornNode } from "acorn";

/** Acorn types a node by kind. This script only looks at the fields it needs. */
export type Node = AcornNode & Record<string, any>;
export interface Source {
  text: string;
  comments: Comment[];
}

export const keyOf = (property: Node): string =>
  property.computed ? "" : (property.key?.name ?? String(property.key?.value));

export const each = (node: Node, look: (child: Node) => void) => {
  for (const value of Object.values(node)) {
    for (const child of Array.isArray(value) ? value : [value]) {
      if (child && typeof child.type === "string") {
        look(child);
      }
    }
  }
};

export const objectIn = (value: Node | undefined): Node | undefined => {
  if (value?.type === "ObjectExpression") {
    return value;
  }
  // Ext.define(name, function (Self) { return { … }; })
  if (value?.type === "FunctionExpression") {
    const line = value.body.body.find(
      ({ type }: Node) => type === "ReturnStatement"
    );
    return objectIn(line?.argument);
  }
  return value?.type === "CallExpression" ? objectIn(value.callee) : undefined;
};

export const valueOf = (object: Node, key: string): Node | undefined =>
  object.properties.find((property: Node) => keyOf(property) === key)?.value;

const strings = (value: Node | undefined): string[] => {
  switch (value?.type) {
    case "Literal": {
      return [String(value.value)];
    }
    case "ArrayExpression": {
      return value.elements.flatMap(strings);
    }
    case "ObjectExpression": {
      return value.properties.flatMap((property: Node) =>
        strings(property.value)
      );
    }
    default: {
      return [];
    }
  }
};

export const stringsOf = (object: Node, key: string) =>
  strings(valueOf(object, key));
