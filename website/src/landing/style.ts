import { FRAME } from "./frame";
import { GROUPS } from "./groupstyle";
import { PAGE } from "./pagestyle";

/**
 * The userscript's tokens the site's theme.css leaves out (src/styles/theme/_tokens.scss), and its controls, ported
 * value for value from src/styles: buttons (ui/_button), tabs (ui/_tabs), menus (ui/_menu) and fields (ui/_field).
 */
const CONTROLS = `
@property --lp-fade-top { syntax: "<number>"; inherits: false; initial-value: 0; }
@property --lp-fade-bottom { syntax: "<number>"; inherits: false; initial-value: 0; }
@property --lp-scrolls { syntax: "<number>"; inherits: false; initial-value: 0; }
@keyframes lp-fade-top { to { --lp-fade-top: 1; } }
@keyframes lp-fade-bottom { from { --lp-fade-bottom: 1; } }
@keyframes lp-scrolls { from, to { --lp-scrolls: 1; } }
@layer components {
.lp {
  --elevated: oklch(0.98 0 0);
  --contrast: oklch(0.12 0 0);
  --on-contrast: oklch(0.97 0 0);
  --interact: oklch(0.87 0 0);
  --fill: oklch(0.922 0 0);
  --focus: oklch(0.15 0 0);
  --inactive: oklch(0.87 0 0);
  --placeholder: oklch(0.708 0 0);
  --success: oklch(0.596 0.145 163.225);
  --warning: oklch(0.739 0.177 58.2);
  --warning-tint: oklch(0.931 0.107 94.6 / 0.2);
  --danger: oklch(0.637 0.237 25.331);
  --text-warning: oklch(0.597 0.144 57.5);
  --text-danger: oklch(0.505 0.213 27.518);
  --grid: rgb(111 111 111 / 0.2);
  --mask: oklch(0.9875 0 0 / 0.8);
  --float: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
  --modal: 0 20px 25px -5px rgb(0 0 0 / 0.03), 0 8px 10px -6px rgb(0 0 0 / 0.03);
  --ring-fill: 0 0 0 1px var(--fill);
  --ring-focus: 0 0 0 1.5px color-mix(in oklab, var(--focus) 50%, transparent);
  --layer: var(--base);
  --shadow-edge: oklch(0 0 0 / 0.12);
  --shadow-drop: oklch(0 0 0 / 0.08);
  --switch: oklch(0.623 0.214 259.815);
  --switch-ring: oklch(0.546 0.245 262.881);
  --switch-thumb: #fff;
  --switch-thumb-off: #fff;
  --switch-off: oklch(0.922 0 0);
  --switch-off-ring: oklch(0.87 0 0);
}
.dark .lp {
  --elevated: oklch(0.12 0 0);
  --contrast: oklch(0.985 0 0);
  --on-contrast: oklch(0.12 0 0);
  --interact: oklch(0.371 0 0);
  --fill: oklch(0.269 0 0);
  --focus: oklch(0.935 0 0);
  --inactive: oklch(0.439 0 0);
  --placeholder: oklch(0.556 0 0);
  --success: oklch(0.765 0.177 163.223);
  --warning: oklch(0.645 0.168 50);
  --warning-tint: oklch(0.353 0.079 65 / 0.37);
  --danger: oklch(0.577 0.245 27.325);
  --text-warning: oklch(0.75 0.183 55.934);
  --text-danger: oklch(0.704 0.191 22.216);
  --grid: rgb(200 200 200 / 0.16);
  --mask: oklch(0.1 0 0 / 0.8);
  --float: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
  --layer: var(--control);
  --shadow-edge: oklch(1 0 0 / 0.1);
  --shadow-drop: oklch(0 0 0 / 0.3);
  --switch: oklch(0.546 0.245 262.881);
  --switch-ring: oklch(0.623 0.214 259.815);
  --switch-thumb: oklch(0.809 0.105 251.813);
  --switch-thumb-off: oklch(0.17 0 0);
  --switch-off: oklch(0.371 0 0);
  --switch-off-ring: oklch(0.439 0 0);
}
.lp {
  font-feature-settings: "calt", "cv02", "cv03", "cv04";
  -webkit-font-smoothing: antialiased;
}
.lp :focus-visible {
  outline: 2px solid var(--brand);
  outline-offset: 0;
}
html:not(.lp-keys) .lp :focus-visible:not(input, textarea) {
  outline: none !important;
}
.lp ::selection {
  background: color-mix(in oklab, var(--brand), transparent 72%);
}
.lp * {
  scrollbar-width: thin;
  scrollbar-color: var(--interact) transparent;
}
.lp .tnum {
  font-variant-numeric: tabular-nums;
}

/* ui/_button.scss */
.lp-btn {
  appearance: none;
  border: 0;
  padding: 0 12px;
  height: 32px;
  border-radius: 8px;
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  gap: 6px;
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  background: var(--base);
  box-shadow: var(--ring), var(--lift);
  color: var(--text);
  transition: transform 0.16s var(--ease), background-color 0.12s, opacity 0.12s;
}
.lp-btn:hover,
.lp-btn[aria-expanded="true"] {
  background: var(--tint);
}
.lp-btn:active {
  transform: scale(0.98);
}
.lp-btn:has(> .lp-i:first-child) {
  padding-left: 10px;
}
.lp-btn.square,
.lp-btn.square:has(> .lp-i:first-child) {
  width: 32px;
  padding: 0;
}
.lp-btn.lg {
  height: 36px;
}
.lp-btn.danger {
  color: var(--text-danger);
}
.lp-btn:disabled {
  background: var(--base);
  color: color-mix(in oklab, currentColor 70%, transparent);
  opacity: 0.5;
  transform: none;
  cursor: not-allowed;
}
.lp-btn.danger:disabled {
  color: color-mix(in oklab, var(--text-danger) 70%, transparent);
}
.lp-btn.primary {
  color: #fff;
  background: linear-gradient(color-mix(in oklab, var(--brand), #fff 15%), var(--brand));
  box-shadow:
    0 0 0 1px color-mix(in oklab, var(--brand), #000 10%),
    inset 0 1px 0 color-mix(in oklab, var(--brand), #fff 30%),
    var(--lift);
}
.lp-btn.primary:hover,
.lp-btn.primary[aria-expanded="true"] {
  background: linear-gradient(
    color-mix(in oklab, var(--brand), #fff 8%),
    color-mix(in oklab, var(--brand), #000 6%)
  );
}
.lp-btn.ghost {
  background: none;
  box-shadow: none;
  color: var(--subtle);
}
.lp-btn.ghost:hover,
.lp-btn.ghost[aria-expanded="true"] {
  background: var(--tint);
  color: var(--text);
}
.lp-btn.sm,
.lp-btn.sm:has(> .lp-i:first-child) {
  padding: 0 8px;
}
.lp-btn.sm {
  height: 26px;
  border-radius: 6px;
  gap: 4px;
  font-size: 13px;
  line-height: 18.5714px;
}
.lp-btn.sm.square {
  width: 26px;
  padding: 0;
}
.lp-btn.flush {
  margin: -4px 0;
  font-size: 12px;
  line-height: 16px;
  color: var(--text);
}
.lp .dim {
  opacity: 0.6;
}

/* ui/_tabs.scss: a recessed track, and a plate that slides to the chosen tab */
.lp-tabs {
  position: relative;
  display: inline-flex;
  flex: none;
  height: 32px;
  border-radius: 6px;
  background: var(--recessed);
  box-shadow: 0 0 0 1px color-mix(in oklab, var(--hairline), transparent 30%);
}
.lp-plate {
  position: absolute;
  top: 0;
  left: var(--plate-left);
  width: var(--plate-width);
  height: 100%;
  border-radius: inherit;
  background: var(--base);
  box-shadow: var(--ring), var(--lift-tab);
  pointer-events: none;
  transition: left 0.2s var(--ease), width 0.2s var(--ease);
}
.lp-tabs:not([data-plate]) > .lp-plate {
  display: none;
}
.lp-tabs:not([data-plate]) > [aria-selected="true"],
.lp-tabs:not([data-plate]) > [aria-checked="true"] {
  background: var(--base);
  box-shadow: var(--ring), var(--lift-tab);
}
.lp-tab {
  appearance: none;
  position: relative;
  border: 0;
  background: none;
  padding: 0 10px;
  border-radius: 6px;
  cursor: pointer;
  white-space: nowrap;
  color: var(--subtle);
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 14px;
  font-weight: 500;
  line-height: 21px;
  transition: color 0.12s;
}
.lp-tab[aria-selected="true"],
.lp-tab[aria-checked="true"],
.lp-tab[aria-expanded="true"],
.lp-tab:hover {
  color: var(--text);
}
.lp .lp-tab:focus-visible {
  outline-offset: -2px;
}
.lp-tabs.sm {
  height: 22px;
  border-radius: 4px;
}
.lp-tabs.sm .lp-tab {
  padding: 0 8px;
  font-size: 12px;
  line-height: 16px;
  border-radius: 4px;
}

/* ui/_menu.scss */
.lp-menu {
  position: absolute;
  z-index: 30;
  min-width: 132px;
  padding: 6px;
  border-radius: 8px;
  background: var(--layer);
  box-shadow: var(--ring), var(--float);
  transition: opacity 0.15s var(--ease);
  outline: none;
}
@starting-style {
  .lp-menu {
    opacity: 0;
  }
}
.lp-item {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 8px;
  height: 33px;
  padding: 0 8px;
  border-radius: 6px;
  color: var(--text);
  font-size: 14px;
  line-height: 33px;
  text-align: left;
  white-space: nowrap;
  cursor: default;
  outline: none;
}
.lp-item:hover,
.lp-item:focus-visible,
.lp-item[aria-selected="true"] {
  background: var(--tint);
}
.lp-item > .lp-i {
  color: var(--subtle);
}
.lp-item:disabled {
  background: none;
  opacity: 0.4;
}
.lp-item.danger,
.lp-item.danger > .lp-i {
  color: var(--text-danger);
}
.lp-item.danger:is(:hover, :focus-visible) {
  background: color-mix(in oklab, var(--danger) 5%, transparent);
}
.lp-sep {
  height: 1px;
  margin: 4px -4px;
  border: 0;
  background: var(--hairline);
}
.lp-item > .end {
  margin-left: auto;
  color: var(--text);
}

/* ui/_field.scss */
.lp-field {
  display: flex;
  align-items: center;
  border-radius: 8px;
  background: var(--control);
  box-shadow: var(--ring);
  transition: box-shadow 0.12s;
}
.lp-field:focus-within {
  box-shadow: var(--ring-focus);
}
.lp-field > .lp-i {
  margin-left: 8px;
  color: var(--subtle);
}
.lp-field input {
  flex: 1;
  min-width: 0;
  height: 32px;
  padding: 0 12px;
  border: 0;
  background: none;
  color: var(--text);
  font-size: 14px;
  line-height: 21px;
  outline: none;
}
.lp-field > .lp-i + input {
  padding-left: 8px;
}
.lp-field input::-webkit-search-cancel-button {
  appearance: none;
  flex: none;
  width: 12px;
  height: 12px;
  margin-left: 8px;
  background: var(--subtle);
  opacity: 1;
  pointer-events: auto;
  cursor: pointer;
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 256 256'%3E%3Cpath d='M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z'/%3E%3C/svg%3E") center / contain;
}
.lp-field input::-webkit-search-cancel-button:hover {
  background: var(--text);
}
.lp-field input::placeholder {
  color: var(--placeholder);
}
.lp-select {
  width: 128px;
  height: 32px;
  padding: 0 32px 0 12px;
  border-radius: 8px;
  background: var(--control) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 256 256' fill='%23888'%3E%3Cpath d='M181.66,170.34a8,8,0,0,1,0,11.32l-48,48a8,8,0,0,1-11.32,0l-48-48a8,8,0,0,1,11.32-11.32L128,212.69l42.34-42.35A8,8,0,0,1,181.66,170.34Zm-96-84.68L128,43.31l42.34,42.35a8,8,0,0,0,11.32-11.32l-48-48a8,8,0,0,0-11.32,0l-48,48A8,8,0,0,0,85.66,85.66Z'/%3E%3C/svg%3E") no-repeat right 12px center / 16px;
  box-shadow: var(--ring), var(--lift);
  color: var(--text);
  font-size: 14px;
  line-height: 20px;
  text-align: left;
  cursor: pointer;
}

}
`;

/** Everything the demo needs, for one <style> tag. */
export const CSS = CONTROLS + FRAME + PAGE + GROUPS;
