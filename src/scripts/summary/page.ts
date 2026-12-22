import type { Chart } from "../lib/chart/data.ts";

export interface SummaryPage {
  stores: Ext.data.Store[];
  ready: () => unknown;
  parts: (() => string)[];
  wait: (() => string)[];
  charts: Chart[];
  chartsOn?: () => boolean;
  bar?: string;
  tall?: boolean;
  timer?: number;
  acts: Record<string, (el: HTMLElement) => void>;
}

export const reader =
  (store: Pick<Ext.data.Store, "getById">) => (key: string) =>
    store.getById(key)?.data.value;

export const percent = (fraction: number, digits = 2) => ({
  percent: fraction * 100,
  value: `${(fraction * 100).toFixed(digits)}%`,
});

export const count = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;
