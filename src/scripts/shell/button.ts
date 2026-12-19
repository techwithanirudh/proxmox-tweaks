import { esc, icon } from "../lib/dom.ts";

export const button = (
  cls: string,
  text: string,
  { glyph, caret }: { glyph?: string; caret?: boolean } = {}
) =>
  `<button type="button" class="pt-btn ${cls}">${glyph ? icon(glyph, 14) : ""}${esc(text)}${caret ? icon("ph:caret-down", 12, "dim") : ""}</button>`;
