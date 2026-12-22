export const COLORS = [
  "background",
  "foreground",
  "card",
  "muted",
  "muted-foreground",
  "accent",
  "primary",
  "primary-foreground",
  "destructive",
  "border",
  "input",
  "ring",
] as const;

export type Scheme = Record<(typeof COLORS)[number], string>;
export interface Palette {
  name: string;
  light: Scheme;
  dark: Scheme;
}

const SAFE = /^[\w\s().,%#/+-]+$/;
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

function scheme(vars: unknown, fallback?: Scheme): Scheme | undefined {
  const given = isRecord(vars) ? vars : {};
  const pairs = COLORS.map((key) => {
    const value = given[key] ?? fallback?.[key];
    return [key, typeof value === "string" && SAFE.test(value) ? value : ""];
  });
  return pairs.every(([, value]) => value)
    ? (Object.fromEntries(pairs) as Scheme)
    : undefined;
}

export const titleOf = (name: string) =>
  name.charAt(0).toUpperCase() + name.slice(1).replaceAll("-", " ");

/** Reads a tweakcn theme, which is a shadcn registry item. */
export function readPalette(item: unknown): Palette | undefined {
  if (!isRecord(item) || !isRecord(item.cssVars)) {
    return;
  }
  const light = scheme(item.cssVars.light);
  const dark = light && scheme(item.cssVars.dark, light);
  const name = typeof item.name === "string" ? titleOf(item.name) : "Custom";
  return dark && { dark, light, name };
}
