import { isWizard } from "./wizard.ts";

const MARGIN = 16;

/**
 * Keeps a dialog centred and on screen while its content changes size. Once someone clicks or types
 * in it, it only moves when it has to, and once they drag or resize it, not at all.
 */
export function keepInPlace(win: any) {
  const form = win instanceof Proxmox.window.Edit;
  let theirs = false;
  let inUse = false;
  let scrolls = false;

  const screen = () => Ext.getBody().getHeight();
  const onScreen = (y: number) =>
    Math.max(MARGIN, Math.min(y, screen() - MARGIN - win.getHeight()));

  const place = () => {
    const most = screen() - 2 * MARGIN;
    if (win.getHeight() > most) {
      if (form) {
        win.setScrollable("y");
        win.addCls("pt-scrolls");
        scrolls = true;
      }
      win.setHeight(most);
    }
    if (theirs) {
      return;
    }
    if (isWizard(win)) {
      // Steps differ in height, so a centred wizard would jump.
      const left = (Ext.getBody().getWidth() - win.getWidth()) / 2;
      win.setPosition(Math.round(left), onScreen(64));
    } else if (inUse) {
      win.setY(onScreen(win.getY()));
    } else {
      win.center();
    }
  };

  if (form) {
    win.formPanel.on("resize", (_: any, __: any, height: number) => {
      const around = win.getHeight() - win.body.getHeight();
      if (scrolls && height + around < screen() - 2 * MARGIN) {
        scrolls = false;
        win.removeCls("pt-scrolls");
        setTimeout(() => !win.destroyed && win.setHeight(null), 0);
      }
    });
  }
  win.on("show", () => {
    const moved = () => {
      theirs = true;
    };
    win.dd?.on("dragstart", moved);
    win.resizer?.on("beforeresize", moved);
    const used = () => {
      inUse = true;
    };
    win.el.dom.addEventListener("mousedown", used, true);
    win.el.dom.addEventListener("keydown", used, true);
    place();
  });
  win.on("resize", () => {
    if (win.isVisible()) {
      place();
    }
  });
}
