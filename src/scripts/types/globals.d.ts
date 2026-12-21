declare function gettext(text: string): string;
declare function cephHealthMuteAction(button: Element): void;

interface Window {
  __errs?: string[];
  __pt?: object;
  __ptMode?: string;
  Ext?: typeof Ext;
  PVE?: typeof PVE;
  Proxmox?: typeof Proxmox;
}

interface RegExp {
  /** It reads a missing text as "undefined", which the code relies on for buttons without one. */
  test(string?: string): boolean;
}

interface Widgets extends ExtWidgets, ProxmoxWidgets {}

type Found<S extends string> = S extends `${string}${" " | ">"}${infer Last}`
  ? Found<Last>
  : S extends `${infer Type}${"[" | "#" | ":"}${string}`
    ? Widget<Type>
    : Widget<S>;
type Widget<Type extends string> = Type extends keyof Widgets
  ? Widgets[Type]
  : any;
/** One config or a list of them, as Ext takes items. */
type Items = import("../lib/ext.ts").Config | import("../lib/ext.ts").Config[];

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
    [flag: `pt${string}`]: any;
  }
  interface Component {
    /** Narrows a component of unknown kind to the class its xtype names. */
    isXType<X extends keyof Widgets>(
      xtype: X,
      shallow?: boolean
    ): this is this & Widgets[X];
    setY(y: number): this;
    /** Null hands the height back to the layout. */
    setHeight(height: number | string | null): this;
    alignTo(
      element: Ext.Component | Ext.dom.Element | HTMLElement | string,
      position?: string,
      offsets?: number[]
    ): this;
    /** The tree record a Proxmox panel shows, passed down from the resource tree. */
    pveSelNode?: Ext.data.TreeModel;
    /** Read by the dock layout: the docked item floats over the body. */
    overlay?: boolean;
  }
  namespace tab {
    /** Its tabs are panels. */
    interface Panel {
      getActiveTab(): Ext.panel.Panel;
    }
  }
  namespace list {
    interface Tree {
      getSelection(): Ext.data.TreeModel;
    }
  }
  namespace menu {
    interface Item {
      iconEl?: Ext.dom.Element;
    }
  }
  namespace form.field {
    /** From the Labelable mixin, which the generator does not merge. */
    interface Base {
      afterLabelTextTpl?: string;
    }
    /** Radio sets it on its prototype. */
    interface Checkbox {
      isRadio?: boolean;
    }
    /** Made when the field renders. */
    interface Text {
      triggerWrap: Ext.dom.Element;
    }
  }
  namespace panel {
    interface Panel {
      iconCls?: string;
      split?: boolean;
      title?: string | null;
      getTitle(): string | null | undefined;
      setBodyStyle(style: string, value: string | number): this;
      getDockedItems<S extends string>(
        selector: S,
        beforeBody?: boolean
      ): Found<S>[];
    }
    interface Table {
      /** The combo grid field that opens this grid as its picker, if it is one. */
      pickerField?: Ext.form.field.Picker & { storageContent?: string };
    }
  }
  namespace view {
    interface AbstractView {
      getNodes(): HTMLElement[];
    }
  }
  namespace container {
    interface Container {
      insert(index: number, component: object): any;
    }
  }
  namespace data {
    /** NodeInterface adds these to tree records at run time, so the generator misses them. */
    interface TreeModel {
      childNodes: TreeModel[];
      parentNode: TreeModel | null;
      cascade(fn: (node: TreeModel) => void): void;
      expand(): void;
      isExpandable(): boolean;
      isRoot(): boolean;
    }
    /** It mixes in Observable, so components can listen to it with mon. */
    interface AbstractStore extends Ext.util.Observable {
      /** A tree store's records are TreeModels. */
      getRange<R extends Ext.data.Model = Ext.data.Model>(): R[];
    }
    /** It mixes in Observable, so components can listen to it with mon. */
    interface Connection extends Ext.util.Observable {}
    interface Store {
      getRange<R extends Ext.data.Model = Ext.data.Model>(): R[];
      /** Set on Proxmox's DiffStore: the store it copies rows from. */
      rstore?: Ext.data.Store;
    }
  }

  const Array: { from<T>(value: T | T[] | null | undefined): T[] };
  const Date: {
    dayNames: string[];
    format(date: globalThis.Date, format: string): string;
  };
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

  namespace panel {
    /** Field configs, as Proxmox's input panels take them, before Ext makes them. */
    interface InputPanel {
      column1?: Items;
      column2?: Items;
      column4?: Items;
      columnB?: Items;
      columnT?: Items;
    }
    /** The view controller that LogView and JournalView define inline. */
    interface LogController extends Ext.app.ViewController {
      running: boolean;
      onFilterChange(...args: unknown[]): void;
      onLiveMode(): void;
      onTimespan(): void;
      processData(lines: object[]): object;
      updateView(...args: unknown[]): void;
    }
    /** LogView or JournalView: the log code handles both. */
    type Log = (LogView | JournalView) &
      Partial<Pick<LogView, "log_select_timespan"> & Pick<JournalView, "unit">>;
    interface LogView {
      log_select_timespan?: boolean;
      url: string;
    }
    /** Set on each instance, like LogView's; the load request reads it. */
    interface JournalView {
      url: string;
    }
    interface StatusView {
      rstore: Proxmox.data.ObjectStore;
    }
  }

  namespace widget {
    /** Its Ext parent, the Cartesian chart, ships outside ext-all, so these come from there. */
    interface RRDChart {
      fieldTitles?: string[];
      /** Each is a field name or a series config; the code reads yField and title off both. */
      fields: any[];
      getStore(): Ext.data.Store;
      title: string;
      titleText?: string;
    }
  }
}

declare namespace PVE {
  namespace guest {
    interface Summary {
      pveSelNode: Ext.data.TreeModel;
      statusStore: Proxmox.data.ObjectStore;
    }
  }
  namespace node {
    /** Ext.define keeps the class body here; Proxmox's controller is in it. */
    interface ACME {
      config: { controller: { onAccountsLoad(...args: unknown[]): void } };
    }
    interface Summary {
      nodeStatus?: PVE.node.StatusView;
    }
  }
  namespace panel {
    interface Config {
      pveSelNode: Ext.data.TreeModel;
    }
    interface GuestStatusView {
      ostype?: string;
    }
  }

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
