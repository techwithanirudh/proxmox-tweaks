import { attempt } from "./dom.ts";

type Class<T> = abstract new (...args: any[]) => T;
type Method = (...args: any[]) => any;
type IsAny<T> = 0 extends 1 & T ? true : false;
type Stock<M> = IsAny<M> extends true ? Method : M extends Method ? M : Method;

/** A component's settings, before Ext has made the component. */
export type Config = Record<string, any>;

interface Hooks<T> {
  before?: (component: T) => void;
  after?: (component: T) => void;
}

/**
 * Runs our code around a class's own set-up: `before` can still change its config, `after` sees its
 * children. Does nothing when this version of Proxmox has no such class.
 */
export function onCreate<T>(
  cls: Class<T> | undefined,
  { before, after }: Hooks<T>
) {
  wrap(cls as any, "initComponent", function (stock, ...args) {
    if (before) {
      attempt("set-up", () => before(this));
    }
    stock(...args);
    if (after) {
      attempt("set-up", () => after(this));
    }
  });
}

/**
 * Replaces a method of a class, or of a single component. The replacement gets the stock method,
 * bound to the same component.
 */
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
  const owner: any = typeof target === "function" ? target.prototype : target;
  const method = owner[name];
  owner[name] = function (...args: any) {
    const stock: any = (...given: any[]) => method?.apply(this, given);
    return replacement.call(this, stock, ...args);
  };
}

/** Adds a class to a config before Ext turns it into a component. */
export const addClass = (config: Config, cls: string) => {
  config.cls = `${config.cls ?? ""} ${cls}`;
};

/** Ext takes a single item, a list, or nothing. */
export const listOf = (items: any): any[] =>
  [].concat(items ?? []).filter(Boolean);

export const dockedToolbars = (panel: any, dock: string): any[] =>
  panel.getDockedItems?.(`toolbar[dock="${dock}"]`) ?? [];

/** Works for a config as well as for a component. */
export const isCheckbox = (item: any) =>
  /checkbox/i.test(item.xtype ?? "") || !!item.isXType?.("checkboxfield");
