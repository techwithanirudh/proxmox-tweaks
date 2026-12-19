import type { Source } from "./source.ts";
import { typeOf } from "./type-text.ts";

export interface Param {
  name: string;
  type: string;
  optional: boolean;
}
export interface Doc {
  kind?: string;
  name?: string;
  type?: string;
  params: Param[];
  returns?: string;
  text: string;
}

/** Text between the braces after a tag, which can hold braces of its own. */
function braced(text: string) {
  if (!text.startsWith("{")) {
    return { rest: text, type: undefined };
  }
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    depth += { "{": 1, "}": -1 }[text[i]] ?? 0;
    if (!depth) {
      return { rest: text.slice(i + 1).trim(), type: text.slice(1, i) };
    }
  }
  return { rest: "", type: undefined };
}

function nameIn(text: string) {
  const optional = text.startsWith("[");
  const [, name = "", rest = ""] = text.match(/^\[?\s*([\w$.]+)(.*)/) ?? [];
  return { alone: !rest.trim(), name, optional };
}

function readTag(doc: Doc, tag: string, body: string) {
  const { type, rest } = braced(body);
  const { alone, name, optional } = nameIn(rest);
  if (tag === "param") {
    if (name && !name.includes(".")) {
      doc.params.push({ name, optional, type: type ?? "" });
    }
  } else if (tag === "return" || tag === "returns") {
    doc.returns = /^this\b/.test(rest) ? "this" : typeOf(type);
  } else if (tag === "chainable") {
    doc.returns = "this";
  } else if (/^(cfg|property|method|event)$/.test(tag)) {
    doc.kind = tag;
    doc.type = type;
    doc.name = type || alone ? name || undefined : undefined;
  } else if (tag === "member" || tag === "class") {
    doc.kind ??= tag;
  }
}

export function readDoc(comment: string): Doc {
  const text = comment.replaceAll(/^\s*\* ?/gm, "");
  const doc: Doc = { params: [], text };
  for (const [, tag, body] of text.matchAll(
    /^\s*@(\w+)[ \t]*([\s\S]*?)(?=^\s*@\w|$(?![\s\S]))/gm
  )) {
    readTag(doc, tag, body.trim());
  }
  return doc;
}

export const docsBetween = (from: number, to: number, { comments }: Source) =>
  comments
    .filter(({ start, end }) => start >= from && end <= to)
    .map(({ value }) => readDoc(value));
