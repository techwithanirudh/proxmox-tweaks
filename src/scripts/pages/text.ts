import { bone } from "../lib/blocks.ts";
import { wrap } from "../lib/ext.ts";
import { failureCard } from "../tables/failures.ts";

export const waitingText = [320, 240, 280]
  .map((width) => `<p>${bone(width)}</p>`)
  .join("");

/** Some pages print "Error" and the server's message as if that were their text. */
export function dressErrors(page: any) {
  const start = `${gettext("Error")} `;
  wrap(page, "update", (stock, html, ...rest) => {
    const failed = typeof html === "string" && html.startsWith(start);
    page.toggleCls("pt-text-failed", failed);
    stock(failed ? failureCard(html.slice(start.length)) : html, ...rest);
  });
}
