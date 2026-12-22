/** The userscript's pages: bars, tables, empty cards and switches, ported from components/_bars, ui/_table and ui/_data. */
export const PAGE = `
@layer components {
/* components/_bars.scss: a page fills the room it has, and its table scrolls inside it */
.lp-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 0 24px 24px;
  font-size: 14px;
  line-height: 21px;
}
.lp-page.many {
  height: auto;
  min-height: 100%;
}
.lp-bare > .lp-page {
  padding: 2px;
}
.lp-bare .lp-pagebar {
  min-height: 48px;
  padding: 0 0 16px;
}
.lp-part {
  display: flex;
  flex-direction: column;
  min-width: 0;
  max-width: 100%;
  min-height: 0;
}
.lp-part.grow {
  flex: 1;
}
.lp-page.many > .lp-part {
  flex: none;
}
@media (min-width: 64rem) {
  .lp-page.side {
    flex-direction: row;
    gap: 24px;
  }
  .lp-page.side > .lp-part {
    flex: 0 1 auto;
  }
}
@media (max-width: 63.99rem) {
  .lp-page.side {
    height: auto;
  }
  .lp-page > .lp-part {
    width: 100% !important;
  }
}
.lp-pagebar {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-height: 72px;
  padding: 24px 0 16px;
}
.lp-pagebar > h2 {
  display: flex;
  flex: 1 1 auto;
  align-items: baseline;
  gap: 8px;
  white-space: nowrap;
  font-size: 16px;
  font-weight: 600;
  line-height: 24px;
}
.lp-pagebar > h2 > span {
  color: var(--subtle);
  font-size: 14px;
  font-weight: 400;
  line-height: 21px;
}
.lp-pagebar > h2 > span:empty {
  display: none;
}
.lp-banner {
  display: flex;
  flex: none;
  gap: 12px;
  margin-top: 24px;
  padding: 12px 16px;
  border-radius: 8px;
  background: var(--warning-tint);
  color: var(--text-warning);
}
.lp-banner > .lp-i {
  margin-top: 2.6px;
}
.lp-banner p {
  font-weight: 500;
  line-height: 19.25px;
}
.lp-banner p + p {
  margin-top: 2px;
  font-size: 13px;
  font-weight: 400;
  line-height: 17.875px;
}
.lp-banner + .lp-part > .lp-pagebar {
  min-height: 68px;
  padding-top: 20px;
}

/* ui/_table.scss */
.lp-rows {
  flex: 0 1 auto;
  min-height: 0;
  overflow: auto;
  border-radius: 8px;
  background: var(--base);
  box-shadow: 0 0 0 1px var(--hairline);
}
.lp-rows.grouped {
  overflow-x: hidden;
  margin: -2px;
  padding: 2px;
  background: none;
  box-shadow: none;
}
.lp-rows.grouped > .group {
  border-radius: 8px;
  background: var(--elevated);
  box-shadow: 0 0 0 1px var(--hairline);
}
.lp-rows.grouped > .group + .group {
  margin-top: 20px;
}
.lp-rows.grouped .body {
  overflow-x: auto;
  border-radius: 8px;
  background: var(--base);
  box-shadow: var(--ring-fill);
}
.lp-group {
  height: 37px;
  padding: 8px 20px;
  color: var(--subtle);
}
.lp-row {
  display: grid;
  align-items: center;
  min-height: 40px;
}
.lp-row:not(.head):hover {
  background: var(--row-over);
}
.lp-row[aria-selected="true"] {
  background: var(--row-on);
}
.lp-row:is(:hover, [aria-selected="true"]) .lp-meter {
  background: var(--interact);
}
.lp-row.head {
  position: sticky;
  top: 0;
  z-index: 1;
  min-height: 35px;
  background: linear-gradient(var(--fill), var(--fill)) bottom / 100% 1px no-repeat var(--elevated);
  color: var(--subtle);
  font-size: 13px;
  font-weight: 500;
  line-height: 18px;
}
.lp-rows.grouped .lp-row.head {
  position: static;
}
.lp-cell {
  min-width: 0;
  overflow: hidden;
  padding: 0 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.lp-cell:has(.lp-switch) {
  overflow: visible;
}
.lp-cell:first-child {
  padding-left: 20px;
}
.lp-cell:last-child {
  padding-right: 20px;
}
.lp-row .sort {
  display: inline-flex;
  margin-left: 4px;
  vertical-align: -1px;
  opacity: 0;
  transition: opacity 0.12s;
}
.lp-row.head:hover .sort {
  opacity: 1;
}
.lp-fold {
  display: flex;
  flex: none;
  align-items: center;
  width: 16px;
  height: 24px;
  margin-right: 8px;
  color: var(--subtle);
}
.lp-fold > .lp-i {
  margin: 0 2px;
  transition: transform 0.15s var(--ease);
}
.lp-fold[aria-expanded="true"] > .lp-i {
  transform: rotate(90deg);
}
.lp .lp-rows:focus-visible {
  outline-offset: 1px;
}

/* ui/_data.scss */
.lp-meter.thin {
  flex: none;
  width: 64px;
  height: 4px;
}
.lp-dot.error {
  background: var(--danger);
}
.lp-switch {
  position: relative;
  display: block;
  width: 32px;
  height: 16px;
  border-radius: 5px;
  background: var(--switch-off);
  box-shadow: 0 0 0 1px var(--switch-off-ring);
  transition: background-color 0.15s;
}
.lp-switch::after {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 16px;
  height: 16px;
  border-radius: 5px;
  background: var(--switch-thumb-off);
  box-shadow: 0 0 1px 0.5px var(--shadow-edge), 0 1px 2px var(--shadow-drop);
  transition: transform 0.15s var(--ease), background-color 0.15s;
}
.lp-switch[aria-checked="true"] {
  background: var(--switch);
  box-shadow: 0 0 0 1px var(--switch-ring);
}
.lp-switch[aria-checked="true"]::after {
  background: var(--switch-thumb);
  transform: translateX(16px);
}
@supports (corner-shape: squircle) {
  .lp-switch,
  .lp-switch::after {
    border-radius: 10px;
    corner-shape: squircle;
  }
}
.lp-check {
  display: flex;
  width: 16px;
  height: 16px;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  background: var(--base);
  color: transparent;
  box-shadow: var(--ring);
}
.lp-check:is(.peer:checked ~ *) {
  background: var(--contrast);
  color: var(--on-contrast);
  box-shadow: 0 0 0 1px var(--contrast);
}
.lp-check:is(.peer:focus-visible ~ *) {
  outline: 2px solid var(--brand);
}
.lp-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 24px;
  padding: 64px 40px;
  border: 1px solid var(--fill);
  border-radius: 12px;
  background: var(--base);
  text-align: center;
}
.lp-empty.bare {
  border: 0;
  background: none;
}
.lp-empty > .lp-i {
  color: var(--inactive);
}
.lp-empty > div {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}
.lp-empty h2 {
  font-size: 20px;
  font-weight: 600;
  line-height: 28px;
}
.lp-empty p {
  max-width: 560px;
  color: var(--subtle);
  font-size: 14px;
  line-height: 21px;
  text-wrap: pretty;
}
.lp-note {
  padding: 16px 20px;
  border-radius: 8px;
  background: var(--canvas);
  box-shadow: 0 0 0 1px var(--hairline);
}
.lp-editor {
  flex: 1;
  min-height: 160px;
  resize: none;
  padding: 16px 20px;
  border-radius: 8px;
  background: var(--base);
  box-shadow: var(--ring);
  font: 13px/24px ui-monospace, Menlo, monospace;
  outline: none;
}
.lp .lp-editor:focus {
  outline: none;
  box-shadow: var(--ring-focus);
}

/* pages/_summary.scss */
.lp-summary {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 24px;
  font-size: 14px;
  line-height: 21px;
}
.lp-tile.plain {
  padding-bottom: 16px;
}

/* components/_stock.scss: a virtual machine's monitor */
.lp-monitor {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  border-radius: 8px;
  background: var(--canvas);
  box-shadow: 0 0 0 1px var(--hairline);
  font: 13px/20px ui-monospace, Menlo, monospace;
}
.lp-monitor:focus-within {
  box-shadow: var(--ring-focus);
}
.lp-monitor pre {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 16px 20px;
  font: inherit;
  white-space: pre-wrap;
}
.lp-monitor form {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 44px;
  padding: 0 20px;
  box-shadow: 0 -1px var(--hairline);
}
.lp-monitor form > span {
  color: var(--subtle);
}
.lp-monitor input {
  flex: 1;
  min-width: 0;
  outline: none;
}
.lp-monitor input::placeholder {
  color: var(--placeholder);
}
}
`;
