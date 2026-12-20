export interface SummaryPage {
  stores: any[];
  ready: () => unknown;
  parts: (() => string)[];
  wait: (() => string)[];
  charts: any[];
  chartsOn?: () => boolean;
  bar?: string;
  tall?: boolean;
  timer?: number;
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
