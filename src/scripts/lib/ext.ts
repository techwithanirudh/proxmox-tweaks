import { attempt } from "./dom.ts";

type Class<T> = abstract new (...args: never[]) => T;
// A stock method whose types are unknown: unknown or never would reject every call to it.
// oxlint-disable-next-line typescript/no-explicit-any
type Method = (...args: any[]) => any;
type IsAny<T> = 0 extends 1 & T ? true : false;
type Stock<M> = IsAny<M> extends true ? Method : M extends Method ? M : Method;

/** An Ext config: open-ended, as Ext reads whatever keys a class defines. */
// oxlint-disable-next-line typescript/no-explicit-any
export type Config = Record<string, any>;

interface Hooks<T> {
  before?: (component: T) => void;
  after?: (component: T) => void;
}

export function onCreate<T extends Pick<Ext.Component, "initComponent">>(
  cls: Class<T> | undefined,
  { before, after }: Hooks<T>
) {
  wrap(cls, "initComponent", function (stock, ...args) {
    if (before) {
      attempt("set-up", () => before(this));
    }
    stock(...args);
    if (after) {
      attempt("set-up", () => after(this));
    }
  });
}

export function wrap<T, Name extends keyof T>(
  target: Class<T> | T | undefined,
  name: Name,
  replacement: (
    this: T,
    stock: Stock<T[Name]>,
    ...args: Parameters<Stock<T[Name]>>
  ) => unknown
) {
  if (!target) {
    return;
  }
  const owner: Record<Name, Method | undefined> =
    typeof target === "function" ? target.prototype : target;
  const method = owner[name];
  owner[name] = function (this: T, ...args: Parameters<Stock<T[Name]>>) {
    const stock = (...given: unknown[]) => method?.apply(this, given);
    return replacement.call(this, stock as Stock<T[Name]>, ...args);
  };
}

export const addClass = (config: Config, cls: string) => {
  config.cls = `${config.cls ?? ""} ${cls}`;
};

export const listOf = <T>(items: T | T[] | null | undefined): T[] =>
  ([] as T[]).concat(items ?? []).filter(Boolean);

export const isCheckbox = (
  item: Config | Ext.Component
): item is Ext.form.field.Checkbox =>
  /checkbox/i.test(item.xtype ?? "") || !!item.isXType?.("checkboxfield");
