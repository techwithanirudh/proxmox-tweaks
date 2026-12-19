import { icon } from "../lib/dom.ts";
import { $, $$, esc, make } from "./html.ts";

function copyButton(text: string) {
  const button = make(
    `<button type="button" class="pt-copy" aria-label="Copy">${icon("ph:copy")}${icon("ph:check")}</button>`
  );
  button.addEventListener("click", async () => {
    await navigator.clipboard.writeText(text);
    button.classList.add("done");
    button.setAttribute("aria-label", "Copied");
    setTimeout(() => {
      button.classList.remove("done");
      button.setAttribute("aria-label", "Copy");
    }, 1600);
  });
  return button;
}

/** Code gets a button to copy it. Commands are copied without their prompt. */
export function dressListings() {
  const boxes = $$("#content :is(.listingblock,.literalblock) > .content");
  for (const box of boxes) {
    const pre = box.querySelector("pre");
    if (!pre) {
      continue;
    }
    const lines = (pre.textContent ?? "").replace(/\n+$/, "").split("\n");
    const isCommand = lines.every((line) => /^[#$] \S/.test(line));
    const texts = isCommand ? lines.map((line) => line.slice(2)) : lines;
    if (isCommand && !pre.firstElementChild) {
      pre.innerHTML = lines
        .map(
          (line, i) =>
            `<span class="pt-prompt">${line[0]} </span>${esc(texts[i])}`
        )
        .join("\n");
    }
    box.parentElement?.append(copyButton(texts.join("\n")));
  }
}

/** Screenshots open over the page instead of in its place. */
export function zoomPictures() {
  const dialog = make<HTMLDialogElement>(
    '<dialog class="pt-zoom" aria-label="Screenshot"><img alt=""></dialog>'
  );
  dialog.addEventListener("click", () => dialog.close());
  document.body.append(dialog);
  $("#content")?.addEventListener("click", (event) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>(
      "a.image"
    );
    const elsewhere = event.metaKey || event.ctrlKey || event.shiftKey;
    const image = dialog.querySelector("img");
    if (link && image && !elsewhere && event.button === 0) {
      event.preventDefault();
      image.src = link.href;
      dialog.showModal();
    }
  });
}
