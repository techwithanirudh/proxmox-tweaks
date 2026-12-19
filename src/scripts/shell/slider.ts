import { attempt, whenRendered } from "../lib/dom.ts";
import { onCreate } from "../lib/ext.ts";

/** Arrow keys move between the tabs, as they do in Proxmox's own tab bars. */
function arrows(bar: HTMLElement) {
  bar.addEventListener("keydown", (event) => {
    const tabs = [...bar.querySelectorAll<HTMLElement>(".pt-tab")];
    const at = tabs.indexOf(document.activeElement as HTMLElement);
    const target: Record<string, number> = {
      ArrowLeft: at - 1,
      ArrowRight: at + 1,
      End: tabs.length - 1,
      Home: 0,
    };
    const to = target[event.key];
    if (at === -1 || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    if (event.key === "ArrowDown" && tabs[at].ariaHasPopup) {
      event.preventDefault();
      tabs[at].click();
    } else if (to !== undefined) {
      event.preventDefault();
      const tab = tabs.at(to % tabs.length) as HTMLElement;
      tab.focus();
      if (!tab.ariaHasPopup) {
        tab.click();
      }
    }
  });
}

/** Slides a pill under the selected tab. Returns a function that puts it in place. */
export function slider(bar: HTMLElement) {
  const ours = bar.classList.contains("pt-tabs");
  if (ours) {
    arrows(bar);
  }
  let pill = bar.querySelector<HTMLElement>(":scope > .ind");
  if (!pill) {
    pill = document.createElement("i");
    pill.className = "ind";
    bar.prepend(pill);
  }
  const { style } = pill;
  let shown = false;
  const place = (jump = false) => {
    const selected = ([...bar.children] as HTMLElement[]).find(
      (el) => el.ariaSelected === "true" && el.offsetWidth
    );
    if (ours) {
      const tabs = [...bar.querySelectorAll<HTMLElement>(".pt-tab")];
      const reachable = selected ?? tabs[0];
      for (const tab of tabs) {
        tab.tabIndex = tab === reachable ? 0 : -1;
      }
    }
    if (!selected) {
      style.opacity = "0";
      shown = false;
      return;
    }
    style.transition = jump || !shown ? "none" : "";
    shown = true;
    style.opacity = "1";
    style.width = `${selected.getBoundingClientRect().width}px`;
    style.transform = `translateX(${selected.offsetLeft}px)`;
  };
  new MutationObserver(() => place()).observe(bar, {
    attributeFilter: ["aria-selected"],
    attributes: true,
    childList: true,
    subtree: true,
  });
  new ResizeObserver(() => place(true)).observe(bar);
  return place;
}

export function installTabs() {
  onCreate(Ext.tab.Bar, {
    after: (bar) =>
      whenRendered(bar, () =>
        attempt("tab bar", () => {
          const row = bar.el.dom.querySelector(".x-box-target");
          if (row) {
            slider(row);
          }
        })
      ),
  });
}
