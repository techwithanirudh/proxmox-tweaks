/**
 * The parts of Ext and Proxmox that types.ts can't read from their classes: global functions, what
 * the page itself sets, and the fields we add.
 */

declare function gettext(text: string): string;
declare function cephHealthMuteAction(button: Element): void;

interface Window {
  __errs?: string[];
  __pt?: object;
  /** Set by tests. */
  __ptMode?: string;
  Ext?: typeof Ext;
  PVE?: typeof PVE;
  Proxmox?: typeof Proxmox;
}

interface Widgets extends ExtWidgets, ProxmoxWidgets {}

/** "panel #foo button[text=OK]" finds a button. */
type Found<S extends string> = S extends `${string}${" " | ">"}${infer Last}`
  ? Found<Last>
  : S extends `${infer Type}${"[" | "#" | ":"}${string}`
    ? Widget<Type>
    : Widget<S>;
type Widget<Type extends string> = Type extends keyof Widgets
  ? Widgets[Type]
  : any;

declare namespace Ext {
  function callback(
    fn: unknown,
    scope?: unknown,
    args?: unknown[],
    delay?: number,
    caller?: unknown
  ): any;
  function create<Name extends string>(name: Name, config?: object): any;
  function defer(fn: () => void, delay: number): number;
  function get(el: string | Element | Ext.dom.Element): Ext.dom.Element;
  function getBody(): Ext.dom.Element;
  function getCmp(id: string): any;
  function htmlDecode(text: string): string;
  function htmlEncode(text: string): string;
  function isNumeric(value: unknown): boolean;
  function isObject(value: unknown): value is Record<string, any>;
  function onReady(fn: () => void): void;
  function override(target: unknown, members: object): void;
  function resumeLayouts(flush?: boolean): void;
  function suspendLayouts(): void;

  namespace ComponentQuery {
    function query<S extends string>(selector: S, root?: unknown): Found<S>[];
  }
  interface Base {
    /** Set by us. */
    [flag: `pt${string}`]: any;
  }
  interface Component {
    /** No height lets the content decide. */
    setHeight(height: null): this;
  }
  namespace container {
    interface Container {
      /** Ext's forms keep these outside their class. */
      insert(index: number, component: object): any;
    }
  }
  namespace data {
    interface Store {
      getRange(): Ext.data.Model[];
    }
  }

  const Array: { from<T>(value: T | T[] | null | undefined): T[] };
  const Date: { format(date: globalThis.Date, format: string): string };
  const Function: {
    createBuffered<F extends (...args: any[]) => any>(
      fn: F,
      buffer: number,
      scope?: unknown
    ): F;
  };
  const Msg: Ext.window.MessageBox;
}

declare namespace Proxmox {
  const NodeName: string | undefined;
  const UserName: string | undefined;
  const defaultLang: string | undefined;
}

declare namespace PVE {
  const UIOptions: any;
  const VersionInfo: { version?: string } | undefined;
}

declare module "virtual:css" {
  const css: string;
  export default css;
}
declare module "virtual:icons" {
  const paths: Record<string, string>;
  export default paths;
}
declare module "virtual:release" {
  const release: { script: string; site: string; version: string };
  export default release;
}
