const tabsOf = (bar: Element) => [
  ...bar.querySelectorAll<HTMLElement>(".pt-tab"),
];

export function markTabs(
  bar: Element,
  isSelected: (tab: HTMLElement, index: number) => boolean
) {
  const tabs = tabsOf(bar);
  const reachable = tabs.find(isSelected) ?? tabs[0];
  for (const [i, tab] of tabs.entries()) {
    tab.setAttribute("aria-selected", String(isSelected(tab, i)));
    tab.tabIndex = tab === reachable ? 0 : -1;
  }
}

export function installTabKeys() {
  document.addEventListener("keydown", (event) => {
    // A key event dispatched on the document itself has no element to start from.
    const from = event.target;
    const tab =
      from instanceof Element ? from.closest<HTMLElement>(".pt-tab") : null;
    if (!tab || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    const tabs = tabsOf(tab.parentElement as Element);
    const at = tabs.indexOf(tab);
    const target: Record<string, number> = {
      ArrowLeft: at - 1,
      ArrowRight: at + 1,
      End: tabs.length - 1,
      Home: 0,
    };
    const to = target[event.key];
    if (event.key === "ArrowDown" && tab.ariaHasPopup) {
      event.preventDefault();
      tab.click();
    } else if (to !== undefined) {
      event.preventDefault();
      const next = tabs.at(to % tabs.length) as HTMLElement;
      next.focus();
      if (!next.ariaHasPopup) {
        next.click();
      }
    }
  });
}
