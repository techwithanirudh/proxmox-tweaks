import { asset } from "../../components/asset";
import { PARTS } from "./parts";

/** Proxmox VE's own look (its Crisp theme and its dark theme), measured from a running 9.3.1 at one zoom level. */
const FRAME = `
.st {
  --bg: #cfcfcf; --panel: #fff; --line: #cfcfcf; --text: #000; --label: #666;
  --side: #f5f5f5; --title-bg: #f5f5f5; --title: #157fcc; --pick: #c2ddf2; --pick-side: #c2ddf2;
  --over: #e2eff8; --alt: #fafafa; --sorted: #eff6fb; --group: #f5f5f5; --group-text: #333;
  --warn-row: #f5e5d8; --mask: rgb(255 255 255 / 0.7); --mask-box: #e4e4e4; --mask-text: #666; --split: #cfcfcf; --split-x: #cfcfcf;
  --btn: #f5f5f5; --btn-line: #d8d8d8; --btn-text: #000; --btn-icon: #666; --btn-over: #ebebeb; --btn-on: #e2e2e2; --btn-on-line: #c7c7c7;
  --in: #f5f5f5; --in-line: #d8d8d8; --in-text: #000; --in-icon: #666; --in-on: #e2e2e2;
  --main: #3892d4; --main-line: #157fcc; --main-over: #2f84c2;
  --field: #fff; --field-line: #cfcfcf; --icon: #555; --icon-on: #000; --icon-off: #cfcfcf; --good: #21bf4b;
  --menu: #fff; --menu-over: #d6e8f6; --fold: #cfcfcf; --track: #f5f5f5; --bar: #c2ddf2; --plot: #d9d9d9; --axis: #000;
  --fail-row: #f4d6d6; --log-warn: #a50; --link: #0000c0; --tab: #3892d4; --tab-bar: #f5f5f5; --foot: #e7e7e7; --shade: #888 0 -1px 15px; --bar-text: #2a2d30;
  position: relative; display: grid; box-sizing: border-box; height: 100%; min-width: 900px;
  grid-template: 39px minmax(0, 1fr) 5px 200px / 300px minmax(0, 1fr); column-gap: 5px; padding: 0 5px 5px;
  background: var(--bg); color: var(--text); font: 300 13px/17px helvetica, arial, verdana, sans-serif;
  font-synthesis: weight; letter-spacing: 0; user-select: none; -webkit-font-smoothing: antialiased;
}
.st[data-logs=false] { grid-template-rows: 39px minmax(0, 1fr) 5px 0; }
.dark .st {
  --bg: #1a1a1a; --panel: #262626; --line: #404040; --text: #f2f2f2; --label: #f2f2f2;
  --side: #262626; --title-bg: #333; --title: #4db5ff; --pick: #595959; --pick-side: #0060a4;
  --over: #595959; --alt: #1a1a1a; --sorted: #1b384c; --group: #1a1a1a; --group-text: #f2f2f2;
  --warn-row: #640; --fail-row: #5c1f1f; --mask: rgb(38 38 38 / 0.5); --mask-box: #333; --mask-text: #f2f2f2; --split: #0d0d0d; --split-x: #1a1a1a;
  --btn: #404040; --btn-line: #595959; --btn-text: #f2f2f2; --btn-icon: #f2f2f2; --btn-over: #595959; --btn-on: #004a80; --btn-on-line: #0060a4;
  --in: #a6a6a6; --in-line: #bfbfbf; --in-text: #1a1a1a; --in-icon: #1a1a1a; --in-on: #bfbfbf;
  --main: #0060a4; --main-line: #0060a4; --main-over: #0078cf;
  --field: #333; --field-line: #333; --icon: #e6e6e6; --icon-on: #e6e6e6; --icon-off: #8c8c8c;
  --menu: #333; --menu-over: #595959; --fold: #e6e6e6; --track: #333; --bar: #0060a4; --plot: #404040; --axis: #0078cf;
  --log-warn: #ffb454; --link: #4db5ff; --tab: #0078cf; --tab-bar: #262626; --foot: #262626; --shade: #000 0 -1px 15px 5px; --bar-text: #f2f2f2;
}
.st-scroll { height: 100%; overflow-x: auto; overflow-y: hidden; background: #cfcfcf; }
.dark .st-scroll { background: #1a1a1a; }
.st :where(button) { font: inherit; color: inherit; text-align: left; cursor: pointer; }
.st button:disabled { cursor: default; }
.st :focus-visible { outline: none; }
.lp-keys .st :focus-visible { outline: 1px solid var(--main-line); outline-offset: -1px; }
.st-fa { flex: none; display: inline-block; position: relative; font: normal 14px/1 "Stock Icons"; text-align: center; }
.st-fa.own { width: 1.15em; height: 1.15em; vertical-align: -0.2em; }
.st .good { color: var(--good); }
.st .warn { color: #fc0; }
.st .bad { color: #ff6c59; }
.st .mid { color: var(--icon); }
.st .dim { color: var(--icon-off); }
.st-fa .cube { position: absolute; right: -5px; bottom: -1px; font-size: 10px; font-style: normal; background: var(--panel); border-radius: 3px; }

.st-top { grid-column: 1 / -1; display: flex; align-items: flex-start; gap: 5.5px; padding: 8px 1px 0 0; }
.st-top img { flex: none; width: 200px; height: 33px; margin: -6px 0 0; }
.dark .st-top img { filter: invert(1) hue-rotate(180deg) brightness(1.1); }
.st-top .version { flex: 1; font-size: 16px; line-height: 20px; padding-top: 2px; white-space: nowrap; }
.st-search { position: relative; flex: none; width: 233px; margin-right: 154px; }
.st-search .results { position: absolute; z-index: 30; top: 24px; left: 0; width: 600px; height: 400px; display: flex; border: 1px solid var(--line); background: var(--panel); box-shadow: var(--shade); }

.st-west { grid-area: 2 / 1; min-height: 0; display: flex; flex-direction: column; gap: 5px; }
.st-tree { flex: 1; min-height: 0; overflow: auto; border: 1px solid var(--line); background: var(--panel); }
.st-node { display: flex; align-items: center; height: 22px; }
.st-node .fold { flex: none; width: 13px; height: 22px; }
.st-node button.fold::before { content: ""; display: block; width: 6px; height: 6px; margin: 0 0 0 4px; border: solid #c4c4c4; border-width: 0 1.5px 1.5px 0; rotate: -45deg; }
.dark .st-node button.fold::before { border-color: #808080; }
.st-node button.fold.open::before { rotate: 45deg; margin-top: -3px; margin-left: 5.5px; }
.st-node .name { flex: 1; display: flex; align-items: center; height: 100%; white-space: nowrap; }
.st-node .name > .st-type { width: 20px; margin-right: 7px; }
.st-node .name > .st-type:has(+ .usage) { margin-right: 0; }
.st-node .usage { display: flex; align-items: flex-end; width: 8px; height: 15.6px; margin-right: 3.5px; padding: 1px; border: 1px solid var(--icon); border-radius: 1px; }
.st-node .usage i { width: 100%; background: var(--icon); }
.st-node:hover, .st-tree .st-node:hover { background: var(--over); }
.st-tree .st-node[data-on=true] { background: var(--pick); }
.st-type { position: relative; display: inline-flex; justify-content: center; width: 21px; color: var(--icon-on); }
.st-type > .st-fa { font-size: 16.25px; }
.st-type > .mark { position: absolute; left: 11px; top: 5px; font-size: 12.2px; text-shadow: -1px 0 var(--panel), 0 1px var(--panel), 1px 0 var(--panel), 0 -1px var(--panel); }
.st-type > .mark:not(.good) { color: #888; }

.st-center { grid-area: 2 / 2; min-width: 0; min-height: 0; display: flex; flex-direction: column; background: var(--panel); }
.st-titlebar { flex: none; display: flex; align-items: center; gap: 8.5px; height: 37px; padding: 0 8.5px 0 8px; border-bottom: 1px solid var(--line); white-space: nowrap; }
.st-titlebar .tags { display: flex; align-items: center; gap: 3px; margin-left: 12px; }
.st-body { flex: 1; min-height: 0; display: flex; }
.st-content { position: relative; flex: 1; min-width: 0; display: flex; flex-direction: column; border-left: 1px solid var(--line); }

.st-side { flex: none; box-sizing: content-box; padding-right: 1px; display: flex; flex-direction: column; min-height: 0; background: var(--side); }
.st-side .list { flex: 0 1 auto; min-height: 0; overflow-y: auto; scrollbar-width: none; }
.st-side .more { flex: none; position: relative; width: 100%; height: 24px; }
.st-side .more.up { height: 18px; }
.st-side .more::before { content: ""; position: absolute; left: 50%; top: 5px; width: 11px; height: 11px; border: solid var(--fold); border-width: 0 1px 1px 0; translate: -50%; rotate: 45deg; }
.st-side .more.up::before { top: 10px; rotate: 225deg; }
.dark .st-side .more::before { border-color: #595959; }
.st-side-item { display: flex; align-items: center; height: 24px; margin-top: 5px; }
.st-side-item > button:first-child { flex: 1; display: flex; align-items: center; height: 100%; white-space: nowrap; }
.st-side-item > button > .st-fa { width: 20px; margin-right: 5px; }
.st-side-item > button > .own { width: 16px; height: 16px; margin: 0 7px 0 2px; }
.st-side-item .cube { background: none; right: -1px; bottom: -2px; }
.st-side-item:hover { background: var(--over); }
.dark .st-side-item:hover { background: #404040; }
.st-side-item[data-on=true], .dark .st-side-item[data-on=true] { background: var(--pick-side); }
.st-side-item .fold { flex: none; display: grid; place-items: center; width: 24px; height: 100%; margin-right: 6px; }
.st-side-item .fold::before { content: ""; border: 5px solid transparent; border-left-color: var(--fold); margin-left: 5px; }
.st-side-item .fold.open::before { border-color: var(--fold) transparent transparent; margin: 5px 0 0; }

.st-handle { grid-area: 3 / 1 / auto / -1; position: relative; z-index: 2; background: var(--split); margin: 0 -5px; }
.st-handle::before { content: ""; position: absolute; left: calc(50% - 24px); top: 0; width: 48px; height: 5px; background: #e1e1e1; }
.st-handle::after { content: ""; position: absolute; left: calc(50% - 4px); top: 1px; border: 4px solid transparent; border-top-color: #b5b5b5; border-bottom-width: 0; }
.st[data-logs=false] .st-handle::after { rotate: 180deg; }
.dark .st-handle::before { background: #595959; }
.dark .st-handle::after { border-top-color: #262626; }
.st-tasks { grid-area: 4 / 1 / auto / -1; min-height: 0; display: flex; flex-direction: column; background: var(--panel); }
.st-tabs { flex: none; display: flex; align-items: center; gap: 9px; height: 36px; padding: 0 10px; background: var(--tab-bar); }
.st-tabs button { height: 24px; padding: 0 8px; border-radius: 2px; }
.st-tabs button[aria-selected=true] { background: var(--tab); color: #fff; }
.st-tabs button:disabled { opacity: 0.35; }
.st-tasks .st-grid { border: solid var(--line); border-width: 1px 1px 0; }
.st-tasks .st-grid .st-row:not(.head) { min-height: 25px; }
`;

export const STOCK_CSS = `
@font-face { font-family: "Stock Icons"; src: url("${asset("fonts/stock-icons.woff2")}") format("woff2"); font-display: block; }
@layer components {${FRAME}${PARTS}}
@media (max-width: 1023px) { .st-scroll > .st { zoom: 0.75; } }
`;
