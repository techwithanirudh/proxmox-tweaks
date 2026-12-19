import { bannerRow } from "../lib/blocks.ts";
import { block, esc, on, whenRendered } from "../lib/dom.ts";

interface Action {
  label: string;
  run: () => void;
}

const banners = new WeakMap<object, { cmp: any; text: string }>();

const setBarHeight = (page: any, height: number) =>
  [page, ...page.query("panel")]
    .flatMap((panel) => panel.getDockedItems?.("toolbar") ?? [])
    .find((toolbar) => toolbar.hasCls("pt-pagebar"))
    ?.setHeight(height);

export function removeBanner(page: any) {
  const banner = banners.get(page);
  if (banner) {
    banner.cmp.destroy();
    banners.delete(page);
    page.removeCls("pt-has-banner");
    setBarHeight(page, 72);
  }
}

/** A warning above the page's title. A page has one at a time. */
export function showBanner(
  page: any,
  title: string,
  note: string,
  action?: Action
) {
  const text = title + note;
  const shown = banners.get(page);
  if (shown?.text === text || page.destroyed) {
    return;
  }
  shown?.cmp.destroy();
  const button = action
    ? `<button type="button" class="pt-btn ghost sm">${esc(action.label)}</button>`
    : "";
  const cmp = block("pt-banner", bannerRow(title, note, button), {
    dock: "top",
  });
  if (action) {
    whenRendered(cmp, () =>
      on(cmp.el.dom.querySelector(".pt-btn"), "click", action.run)
    );
  }
  banners.set(page, { cmp, text });
  page.addCls("pt-has-banner");
  page.insertDocked(0, cmp);
  setBarHeight(page, 68);
}
