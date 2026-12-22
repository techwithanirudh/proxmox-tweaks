/** The userscript's data, page, sidebar and task styles, ported from src/styles: ui/_data, pages/_summary, sidebar/_sidebar, components/_bars, ui/_table and the motion in theme/_mixins and pages/_log. */
export const FRAME = `
@layer components {
/* ui/_data.scss */
.lp-dot {
  flex: none;
  display: inline-block;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--interact);
}
.lp-dot.on {
  background: var(--success);
}
.lp-dot.none {
  background: none;
}
.lp-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 99px;
  font-size: 12px;
  font-weight: 500;
  line-height: 16px;
  white-space: nowrap;
  background: var(--badge);
  color: var(--badge-text);
}
.lp-badge.warning {
  background: var(--warning-tint);
  color: var(--text-warning);
}
.lp-meter {
  position: relative;
  display: block;
  height: 6px;
  border-radius: 99px;
  background: var(--fill);
  overflow: hidden;
}
.lp-meter > i {
  position: absolute;
  inset: 0 auto 0 0;
  border-radius: 99px;
  background: var(--brand);
  transition: width 0.5s var(--ease);
}
.lp-meter.high > i {
  background: var(--warning);
}
.lp-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  border-radius: 8px;
  background: var(--elevated);
  box-shadow: 0 0 0 1px var(--hairline);
}
.lp-card > header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px 16px;
  min-height: 37px;
  padding: 8px 20px;
  color: var(--subtle);
}
.lp-card > header h3 {
  font-size: 14px;
  font-weight: 500;
  line-height: 21px;
}
.lp-inner {
  position: relative;
  min-width: 0;
  border-radius: 8px;
  background: var(--base);
  box-shadow: var(--ring-fill);
}
.lp-card > .lp-inner {
  flex: 1;
}

/* pages/_summary.scss */
.lp-tile {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  padding: 16px 20px 20px;
  border-radius: 8px;
  background: var(--base);
  box-shadow: var(--ring), var(--lift);
  font-size: 14px;
  line-height: 21px;
}
.lp-plain {
  border-radius: 8px;
  background: var(--base);
  box-shadow: var(--ring), var(--lift);
}
.lp-facts {
  display: grid;
  align-content: start;
  gap: 8px 32px;
  grid-template-columns: auto minmax(0, 1fr);
  font-size: 14px;
  line-height: 21px;
}
.lp-facts :is(dt, dd) {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.lp-facts dt {
  color: var(--subtle);
}

/* sidebar/_sidebar.scss */
.lp-tree .row {
  display: flex;
  height: 34px;
  margin-bottom: 1px;
  font-size: 13px;
  font-weight: 500;
  line-height: 18.5714px;
}
.lp-tree .elbow {
  position: relative;
  flex: none;
  width: 24px;
}
.lp-tree .elbow::after {
  content: "";
  position: absolute;
  inset: 0 auto -1px 18px;
  width: 1px;
  background: var(--line);
}
.lp-tree .text {
  position: relative;
  display: flex;
  flex: 1;
  min-width: 0;
  align-items: center;
  gap: 8px;
  padding: 0 12px 0 10px;
  border-radius: 8px;
}
.lp-tree .text:hover {
  background: var(--row-over);
}
.lp-tree .text:has([aria-current="true"]) {
  background: var(--row-on);
}
.lp-tree .pick {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 8px;
  outline: none;
  text-align: left;
}
.lp-tree .pick::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 8px;
}
.lp .lp-tree .pick:focus-visible::after {
  outline: 2px solid var(--brand);
  outline-offset: -2px;
}
.lp-tree .pick > .lp-i {
  opacity: 0.4;
}
.lp-tree .name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.lp-tree .off .name {
  color: var(--subtle);
}
.lp-tree .off > .lp-i {
  opacity: 0.25;
}
.lp-tree .caret {
  position: relative;
  z-index: 1;
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 34px;
  margin: 0 -8px 0 -6px;
  opacity: 0.4;
  transition: opacity 0.15s;
}
.lp-tree .text:hover .caret,
.lp-tree .caret:focus-visible {
  opacity: 1;
}
.lp-tree .caret > .lp-i {
  transition: transform 0.15s var(--ease);
}
.lp-tree .caret[aria-expanded="true"] > .lp-i {
  transform: rotate(90deg);
}
.lp-tree .meta {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--subtle);
  font-size: 12px;
  font-weight: 400;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
}

/* components/_bars.scss and ui/_table.scss: the task list docked under the page */
.lp-tasks-bar {
  display: flex;
  width: 100%;
  height: 48px;
  align-items: center;
  gap: 12px;
  padding: 0 24px;
  border-top: 1px solid var(--line);
  background: var(--canvas);
  color: var(--text);
  font-size: 13px;
  line-height: 18.5714px;
  text-align: left;
  cursor: pointer;
}
.lp-tasks-bar:hover {
  background: var(--tint);
}
.lp-tasks-bar .last {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 8px;
  color: var(--subtle);
}
.lp-grid {
  width: 100%;
  min-width: 900px;
  table-layout: fixed;
  border-collapse: collapse;
  font-size: 13px;
  line-height: 19px;
}
.lp-grid th {
  position: sticky;
  top: 0;
  z-index: 1;
  padding: 10px 12px 9px;
  background: var(--elevated);
  box-shadow: inset 0 1px var(--hairline), inset 0 -1px var(--hairline);
  color: var(--subtle);
  font-weight: 500;
  line-height: 18px;
  text-align: left;
}
.lp-grid td {
  height: 32px;
  padding: 6.5px 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.lp-grid tr > :first-child {
  padding-left: 24px;
}
.lp-grid tbody tr:hover {
  background: var(--row-over);
}
.lp-sub {
  color: var(--subtle);
}
.lp-table {
  overflow-x: auto;
  border-radius: 8px;
  background: var(--base);
  box-shadow: 0 0 0 1px var(--hairline);
}
.lp-table table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
  line-height: 21px;
}
.lp-table th {
  padding: 8px 12px;
  background: var(--elevated);
  border-bottom: 1px solid var(--fill);
  color: var(--subtle);
  font-size: 13px;
  font-weight: 500;
  line-height: 18px;
  text-align: left;
  white-space: nowrap;
}
.lp-table td {
  height: 40px;
  padding: 9px 12px;
  white-space: nowrap;
}
.lp-table tr > :first-child {
  padding-left: 20px;
}
.lp-table tr > :last-child {
  padding-right: 20px;
}
.lp-table tbody tr + tr {
  border-top: 1px solid var(--hairline);
}
.lp-table tbody tr:hover {
  background: var(--row-over);
}

/* theme/_mixins.scss: scrollers fade at an edge that has more to show */
@supports (animation-timeline: scroll()) {
  .lp-fade {
    animation: lp-fade-top linear both, lp-fade-bottom linear both, lp-scrolls linear both;
    animation-timeline: scroll(self);
    animation-range: 0 24px, calc(100% - 24px) 100%, 0 calc(100% + 1px);
    mask-image: linear-gradient(
      transparent,
      #000 calc(var(--lp-fade-top) * var(--lp-scrolls) * 24px),
      #000 calc(100% - var(--lp-fade-bottom) * var(--lp-scrolls) * 24px),
      transparent
    );
  }
}

.lp-link {
  color: var(--link);
  font-weight: 500;
  text-decoration: underline;
  text-decoration-color: color-mix(in oklab, var(--link), transparent 60%);
  text-underline-offset: 3px;
}
.lp input:focus-visible {
  outline: none;
}

/* the log's settings and dialogs: opacity and a slight scale (pages/_log.scss, dialog/_window.scss) */
.lp-pop {
  transition: opacity 0.15s var(--ease), transform 0.15s var(--ease);
  transform-origin: right top;
}
@starting-style {
  .lp-pop {
    opacity: 0;
    transform: scale(0.97);
  }
}
.lp-window {
  transition: opacity 0.18s var(--ease);
}
@starting-style {
  .lp-window {
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .lp *,
  .lp *::before,
  .lp *::after {
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
  }
}

}
`;
