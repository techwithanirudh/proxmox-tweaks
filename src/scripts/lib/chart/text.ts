export interface Unit {
  divisor: number;
  suffix: string;
}

const ruler = document
  .createElement("canvas")
  .getContext("2d") as CanvasRenderingContext2D;
export const textWidth = (svg: Element, text: string) => {
  ruler.font = `12px ${getComputedStyle(svg).fontFamily}`;
  return ruler.measureText(text).width;
};

const short = (v: number) => {
  const digits = v >= 10 ? 1 : 2;
  return String(+v.toFixed(v >= 100 ? 0 : digits));
};

export const valueText = (v: number | undefined, { divisor, suffix }: Unit) => {
  if (v == null || Number.isNaN(v)) {
    return "–";
  }
  if (suffix === "%") {
    return `${v >= 1 ? v.toFixed(1) : short(v)}%`;
  }
  const scaled = v / divisor;
  return suffix
    ? `${scaled.toFixed(scaled >= 100 ? 0 : 1)}${suffix}`
    : short(scaled);
};

export const tickText = (y: number, { suffix }: Unit) =>
  `${+y.toFixed(4)}${suffix}`;
