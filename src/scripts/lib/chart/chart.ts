import { esc, on } from "../dom.ts";
import { sentence } from "../wording.ts";
import { EDGE, seriesOf, viewOf } from "./data.ts";
import type { Row, View } from "./data.ts";
import { chartSvg, cursorHtml, legendHtml, tipHtml } from "./draw.ts";

const TIP_GAP = 12;
const NS = "http://www.w3.org/2000/svg";
let uid = 0;

function followPointer(
  svg: SVGSVGElement,
  tip: HTMLElement,
  viewNow: () => View | undefined
) {
  on(svg, "pointermove", (event) => {
    const view = viewNow();
    if (!view?.rows.length) {
      return;
    }
    const distance = (row: Row) => Math.abs(view.x(row.t) - event.offsetX);
    const nearest = view.rows.reduce((a, b) =>
      distance(b) < distance(a) ? b : a
    );
    (svg.querySelector(".cursor") as Element).innerHTML = cursorHtml(
      nearest,
      view
    );
    tip.hidden = false;
    tip.innerHTML = tipHtml(nearest, view);
    const at = view.x(nearest.t) + 16;
    const width = tip.offsetWidth;
    const fits = at + width + TIP_GAP <= svg.clientWidth + 16;
    tip.style.transform = `translate(${fits ? at + TIP_GAP : at - width - TIP_GAP}px, ${EDGE}px)`;
  });
  on(svg, "pointerleave", () => {
    tip.hidden = true;
    svg.querySelector(".cursor")?.replaceChildren();
  });
}

/** Draws one of Proxmox's charts our way, from the same data. */
export function chartCard(chart: any) {
  const series = seriesOf(chart);
  const id = `pt-g${uid++}`;
  const el = document.createElement("section");
  el.className = "pt-card pt-chart";
  el.innerHTML = `<header><h3>${esc(sentence(chart.titleText ?? chart.title))}</h3><div class="legend"></div></header><div class="in"><svg xmlns="${NS}" role="img" aria-label="${esc(sentence(chart.title))}"></svg><div class="tip" hidden></div></div>`;
  const svg = el.querySelector("svg") as SVGSVGElement;
  const legend = el.querySelector(".legend") as HTMLElement;
  let view: View | undefined;

  const draw = () => {
    const width = (svg.parentElement as Element).clientWidth - 28;
    const height = +(el.dataset.h ?? 0) || 190;
    if (width < 80) {
      return;
    }
    view = viewOf(chart, series, svg, [width, height]);
    legend.innerHTML = legendHtml(series, view);
    svg.setAttribute("width", String(width));
    svg.setAttribute("height", String(height));
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.innerHTML = chartSvg(view, id);
  };

  on(legend, "click", (event) => {
    const button = event.target.closest("button");
    if (!button || series.length < 2) {
      return;
    }
    const picked = series[button.dataset.i];
    picked.off = !picked.off;
    if (series.every((s) => s.off)) {
      picked.off = false;
    }
    chart.onLegendChange?.(
      null,
      { data: { disabled: picked.off } },
      null,
      picked.index
    );
    draw();
  });
  followPointer(svg, el.querySelector(".tip") as HTMLElement, () => view);

  const store = chart.getStore();
  const resized = new ResizeObserver(draw);
  resized.observe(el);
  store.on("load", draw);
  store.on("datachanged", draw);
  return {
    draw,
    el,
    stop: () => {
      resized.disconnect();
      store.un("load", draw);
      store.un("datachanged", draw);
    },
  };
}
