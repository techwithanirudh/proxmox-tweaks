import { withChapters } from "./chapters.ts";
import { dressListings, zoomPictures } from "./content.ts";
import { drawContents } from "./contents.ts";
import { drawBar, drawChapters, drawHeading, drawPager } from "./frame.ts";
import { $, here, parsed, reached } from "./html.ts";
import { dressOptions } from "./options.ts";
import { drawOverview } from "./overview.ts";

/** What we add moves the text, so go to the linked section again, unless the reader has moved. */
function keepPlace() {
  let moved = false;
  const stay = () => {
    moved = true;
  };
  for (const type of ["wheel", "touchmove", "keydown", "pointerdown"]) {
    addEventListener(type, stay, { once: true, passive: true });
  }
  return () => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (id && !moved) {
      $(`#${CSS.escape(id)}`)?.scrollIntoView({ behavior: "instant" });
    }
  };
}

export async function installManual() {
  const isStart = here() === "index.html";
  const { classList } = document.documentElement;
  classList.add("pt-docs");
  classList.toggle("pt-start", isStart);
  const goToSection = keepPlace();
  await reached("body");
  drawBar();
  const chapters = withChapters(async (groups) => {
    drawChapters(groups);
    await reached("#content");
    drawHeading(groups);
    await parsed();
    if (isStart) {
      drawOverview(groups);
    } else {
      drawPager(groups);
    }
  });
  await parsed();
  if (!isStart) {
    drawContents();
    dressListings();
    dressOptions();
    zoomPictures();
    goToSection();
  }
  await chapters;
  goToSection();
}
