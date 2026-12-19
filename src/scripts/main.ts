import css from "virtual:css";

import { installManual } from "./manual/manual.ts";
import { applyTheme } from "./shell/theme.ts";
import { restyle } from "./start.ts";

const MANUAL = /^\/pve-docs\//;
/** Consoles, the API viewer and the mobile page keep Proxmox's own look. */
const STANDALONE = /^\/(api2|novnc|xtermjs|pve2|pwt|pve-docs\/api-viewer)\//;

function addStyles() {
  // The script had another name up to 0.6. Both can be there for one load while it updates.
  document.querySelector("#proxmox-restyled")?.remove();
  document.querySelector("#proxmox-tweaks")?.remove();
  const style = document.createElement("style");
  style.id = "proxmox-tweaks";
  style.textContent = css;
  document.documentElement.append(style);
  return style;
}

/** Focus rings show for people who use the keyboard. */
function watchKeyboard({ classList }: HTMLElement) {
  addEventListener(
    "keydown",
    (event) => {
      const plain = !event.metaKey && !event.ctrlKey && !event.altKey;
      if (plain && /^(Tab|Arrow)/.test(event.key)) {
        classList.add("pt-keys");
      }
    },
    true
  );
  addEventListener("pointerdown", () => classList.remove("pt-keys"), true);
}

function start() {
  const html = document.documentElement;
  const me = {};
  window.__pt = me;
  const style = addStyles();
  applyTheme();
  if (MANUAL.test(location.pathname)) {
    installManual();
    return;
  }
  html.classList.add("pt");
  const show = () => html.classList.add("pt-ready");
  setTimeout(show, 4000); // whatever goes wrong, the page shows

  /** Draws an empty frame as soon as we know that someone is signed in. */
  const frame = () => {
    if (!window.Proxmox) {
      requestAnimationFrame(frame);
    } else if (Proxmox.UserName) {
      html.classList.add("pt-frame");
    }
  };
  frame();
  watchKeyboard(html);

  const install = () => {
    if (window.__pt !== me) {
      style.remove(); // another copy of the script took over
    } else if (window.Ext && window.PVE) {
      restyle(show);
    } else {
      show();
    }
  };
  if (window.PVE?.panel?.Config) {
    install();
  } else {
    document.addEventListener("DOMContentLoaded", install, { once: true });
  }
}

if (
  window.top === window &&
  !/[?&](console|novnc)=/.test(location.search) &&
  !STANDALONE.test(location.pathname)
) {
  start();
}
