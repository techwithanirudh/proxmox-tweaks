import { bone } from "../lib/blocks.ts";
import { wrap } from "../lib/ext.ts";
import { failureCard } from "../tables/failures.ts";

export const waitingText = [320, 240, 280]
  .map((width) => `<p>${bone(width)}</p>`)
  .join("");

export function dressErrors(page: Ext.panel.Panel) {
  const start = `${gettext("Error")} `;
  wrap(page, "update", (stock, html, ...rest) => {
    const failed = typeof html === "string" && html.startsWith(start);
    page.toggleCls("pt-text-failed", failed);
    stock(failed ? failureCard(html.slice(start.length)) : html, ...rest);
  });
}
