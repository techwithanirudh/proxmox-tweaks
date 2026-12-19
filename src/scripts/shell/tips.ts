import { wrap } from "../lib/ext.ts";

const GAP = 8;
/** Something wider gets its tip at the pointer, not at its middle. */
const WIDE = 320;

/** Tips sit above what they are about, in the middle, or below it when there is no room. */
export function installTips() {
  wrap(Ext.tip.ToolTip, "getAlignRegion", function (stock, ...args) {
    const region = stock(...args);
    const target = this.currentTarget?.dom;
    if (!target || this.trackMouse || this.anchor) {
      return region;
    }
    const box = target.getBoundingClientRect();
    const width = this.getWidth();
    const height = this.getHeight();
    const centre = box.left + box.width / 2;
    const middle =
      box.width > WIDE ? (this.pointerEvent?.getX?.() ?? centre) : centre;
    const above = box.top - height - GAP;
    const x = Math.round(
      Math.max(GAP, Math.min(middle - width / 2, innerWidth - width - GAP))
    );
    const y = Math.round(above >= GAP ? above : box.bottom + GAP);
    return new Ext.util.Region(y, x + width, y + height, x);
  });
}
