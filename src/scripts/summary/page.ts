/** What a summary shows. Everything in it comes from stores and widgets Proxmox already has. */
export interface SummaryPage {
  stores: any[];
  ready: () => unknown;
  /** Each part returns its HTML. They are drawn again with every answer. */
  parts: (() => string)[];
  /** What the parts look like until then. */
  wait: (() => string)[];
  /** Proxmox's own charts. Ours draw the same data. */
  charts: any[];
  chartsOn?: () => boolean;
  /** Replaces the title with the time range above the charts. */
  bar?: string;
  tall?: boolean;
  /** Milliseconds between two draws, for what no store tells us about. */
  timer?: number;
  /** What the buttons with a `data-act` do. */
  acts: Record<string, (el: HTMLElement) => void>;
}

export const reader = (store: any) => (key: string) =>
  store.getById(key)?.data.value;

export const percent = (fraction: number, digits = 2) => ({
  percent: fraction * 100,
  value: `${(fraction * 100).toFixed(digits)}%`,
});

export const count = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;
