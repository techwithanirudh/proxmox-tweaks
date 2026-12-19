/** Turns a docked toolbar into a popover under a button. Returns a function that opens or closes it. */
export function popover(panel: any, anchor: HTMLElement, closed?: () => void) {
  const away = ({ target }: PointerEvent) => {
    const el = target as Element;
    const inside =
      panel.el?.dom.contains(el) ||
      anchor.contains(el) ||
      el.closest?.(".x-layer:not(.x-window)");
    if (!inside) {
      toggle(false);
    }
  };
  const escape = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || panel.query("[isExpanded]").length) {
      return;
    }
    event.stopPropagation();
    event.preventDefault();
    toggle(false);
    anchor.focus();
  };
  const listen = (open: boolean) => {
    removeEventListener("pointerdown", away, true);
    removeEventListener("keydown", escape, true);
    if (open) {
      addEventListener("pointerdown", away, true);
      addEventListener("keydown", escape, true);
    }
  };
  const toggle = (open: boolean = panel.hidden) => {
    if (open === !panel.hidden) {
      return;
    }
    for (const field of panel.query("pickerfield")) {
      field.collapse();
    }
    panel.setHidden(!open);
    anchor.setAttribute("aria-expanded", String(open));
    anchor.classList.toggle("open", open);
    listen(open);
    if (!open) {
      closed?.();
    } else if (document.documentElement.classList.contains("pt-keys")) {
      setTimeout(() => panel.down("field")?.focus(), 50);
    }
  };
  anchor.setAttribute("aria-expanded", "false");
  panel.on("destroy", () => listen(false));
  return toggle;
}
