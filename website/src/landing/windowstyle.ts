const CARETS = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 256 256'%3E%3Cpath d='M181.66,170.34a8,8,0,0,1,0,11.32l-48,48a8,8,0,0,1-11.32,0l-48-48a8,8,0,0,1,11.32-11.32L128,212.69l42.34-42.35A8,8,0,0,1,181.66,170.34Zm-96-84.68L128,43.31l42.34,42.35a8,8,0,0,0,11.32-11.32l-48-48a8,8,0,0,0-11.32,0l-48,48A8,8,0,0,0,85.66,85.66Z'/%3E%3C/svg%3E") center / 16px no-repeat`;

const DATE = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 256 256'%3E%3Cpath d='M208,32H184V24a8,8,0,0,0-16,0v8H88V24a8,8,0,0,0-16,0v8H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32ZM72,48v8a8,8,0,0,0,16,0V48h80v8a8,8,0,0,0,16,0V48h24V80H48V48ZM208,208H48V96H208V208Z'/%3E%3C/svg%3E") center / 16px no-repeat`;

/** The frame of a window (ui/dialog/_window.scss, _footer.scss and _wizard.scss). */
const FRAME = `
.fx-mask { position: absolute; inset: 0; z-index: 40; container-type: size; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 16px; background: var(--mask); font-size: 14px; line-height: 21px; transition: opacity 0.18s var(--ease); }
@starting-style { .fx-mask { opacity: 0; } }
.fx-mask.wizard { justify-content: flex-start; padding-top: 0; }
.fx-mask.wizard::before { content: ""; flex: 0 999 64px; min-height: 32px; }
.fx-window { flex: 0 1 auto; min-height: 0; display: flex; flex-direction: column; max-width: 100%; padding: 6px; border-radius: 12px; background: var(--elevated); box-shadow: var(--ring), var(--modal); outline: none !important; }
.fx-window > header { flex: none; display: flex; align-items: flex-start; gap: 12px; padding: 16px 18px; border-radius: 8px 8px 0 0; background: var(--base); box-shadow: var(--ring-fill); clip-path: inset(-1px -1px 0); }
.fx-window > header > div { flex: 1; min-width: 0; }
.fx-window h3 { font-size: 16px; font-weight: 500; line-height: 24px; }
.fx-window h3 + p { margin-top: 4px; color: var(--subtle); }
.fx-tool { position: relative; flex: none; width: 16px; height: 16px; margin-top: 4px; color: var(--subtle); transition: opacity 0.15s var(--ease); }
.fx-tool::before { content: ""; position: absolute; inset: -6px; border-radius: 6px; }
.fx-tool .lp-i { position: relative; }
.fx-tool:hover { color: var(--text); }
.fx-tool:hover::before { background: var(--tint); }
.fx-tool:disabled { opacity: 0; pointer-events: none; }
.fx-body { flex: 0 1 auto; min-height: 0; display: flex; flex-direction: column; border-radius: 0 0 8px 8px; background: var(--base); box-shadow: 1px 0 var(--fill), -1px 0 var(--fill), 0.7px 0.7px var(--fill), -0.7px 0.7px var(--fill), 0 1px var(--fill); timeline-scope: --fx; }
.fx-scroll { flex: 0 1 auto; min-height: 0; overflow: hidden auto; overscroll-behavior: contain; border-radius: inherit; scroll-timeline: --fx; }
.fx-steps { flex: none; height: 51px; margin-top: -1px; padding: 1px 18px 0; overflow: auto hidden; scrollbar-width: none; }
.fx-steps .lp-tab:disabled { color: var(--inactive); cursor: default; }
.fx-more { flex: none; display: flex; align-items: flex-start; gap: 8px; height: 39px; margin: 0 16px; padding: 0 2px; cursor: pointer; }
.fx-more .lp-check { margin-top: 2.5px; }
@supports (animation-timeline: scroll()) {
  .fx-more { animation: fx-line linear both; animation-timeline: --fx; }
}
.fx-window.more .fx-form { height: calc(var(--h) + 3px); }
.fx-foot { flex: none; display: flex; align-items: flex-end; gap: 8px; height: 43px; }
.fx-foot .lp-btn { height: 36px; }
.fx-foot .lp-btn.plain { background: none; box-shadow: none; }
.fx-foot .lp-btn.plain:hover { background: var(--tint); }
.fx-foot .lp-btn.plain .lp-i { color: var(--subtle); }
.fx-foot .lp-btn.primary:disabled { background: linear-gradient(color-mix(in oklab, var(--brand), #fff 15%), var(--brand)); color: rgb(255 255 255 / 0.7); }
`;

/** The fields (ui/_field.scss, ui/dialog/_form.scss). */
const FIELDS = `
.fx-form { position: relative; height: var(--h); }
.fx-form > * { position: absolute; left: var(--x); top: var(--y); width: var(--w); height: var(--h); margin: 0; }
.fx-label { font-weight: 500; white-space: nowrap; }
.fx-tick + .fx-label { width: auto; font-weight: 400; cursor: pointer; }
.fx-tick + .fx-label.tall { width: var(--w); white-space: normal; }
.fx-tick.off + .fx-label { color: color-mix(in oklab, var(--text) 50%, transparent); cursor: default; }
.fx-field { display: flex; align-items: center; border-radius: 8px; background: var(--control); box-shadow: var(--ring); transition: box-shadow 0.12s; }
.fx-field:is(:focus-within, .open) { box-shadow: var(--ring-focus); }
.fx-field:has([aria-invalid=true]) { box-shadow: 0 0 0 1px var(--danger); }
.fx-field :is(input, textarea) { flex: 1; min-width: 0; height: 100%; padding: 0 12px; border: 0; background: none; color: var(--text); font: inherit; outline: none; }
.fx-field.area { align-items: stretch; }
.fx-field textarea { padding: 7px 12px; resize: none; }
.fx-field ::placeholder { color: var(--placeholder); opacity: 1; }
.fx-field.off { color: var(--inactive); }
.fx-field.off :is(input, textarea) { color: inherit; }
.fx-field.pick > button:first-child { flex: 1; min-width: 0; height: 100%; padding: 0 0 0 12px; text-align: left; outline: none; }
.fx-field.pick > button > span:first-child { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fx-field.pick > .empty { color: var(--placeholder); }
.fx-field.pick.off > button { color: var(--inactive); }
.fx-field .clear { flex: none; display: grid; place-items: center; width: 20px; height: 100%; color: var(--subtle); }
.fx-field .clear:hover { color: var(--text); }
.fx-field .arrow { pointer-events: none; margin-left: -32px; }
.fx-field.pick > button:first-child { padding-right: 32px; }
.fx-field .clear { margin-left: -52px; margin-right: 32px; }
.fx-field.pick:has(.clear) > button:first-child { padding-right: 54px; }
.fx-field :is(.arrow, .spin) { flex: none; position: relative; width: 32px; height: 100%; }
.fx-field :is(.arrow, .spin)::before { content: ""; position: absolute; inset: 0; background: var(--subtle); mask: ${CARETS}; pointer-events: none; }
.fx-field.off :is(.arrow, .spin)::before { opacity: 0.5; }
.fx-field .arrow.date::before { mask: ${DATE}; }
.fx-field .spin button { display: block; width: 100%; height: 50%; }
.fx-tick input { appearance: none; position: absolute; inset: 0; margin: 0; border-radius: 4px; background: var(--base); box-shadow: var(--ring); cursor: pointer; }
.fx-tick.radio input { border-radius: 50%; }
.fx-tick .lp-i { position: absolute; inset: 2px; color: var(--on-contrast); opacity: 0; pointer-events: none; }
.fx-tick input:checked { background: var(--contrast); box-shadow: 0 0 0 1px var(--contrast); }
.fx-tick input:checked + .lp-i { opacity: 1; }
.fx-tick.radio input:checked::after { content: ""; position: absolute; inset: 5px; border-radius: 50%; background: var(--on-contrast); }
.fx-tick.off { opacity: 0.5; }
.fx-tick.off input { cursor: default; }
.fx-show { color: var(--subtle); white-space: pre-line; overflow: hidden; text-overflow: ellipsis; }
.fx-text { white-space: pre-line; }
.fx-text.note:not(.tall) { width: auto; white-space: nowrap; }
.fx-text.head { width: auto; font-size: 15px; font-weight: 600; line-height: 20px; white-space: nowrap; }
.fx-text.label { width: auto; font-weight: 500; line-height: 17px; white-space: nowrap; }
.fx-text.hint { width: calc(var(--w) + 24px); height: auto; min-height: calc(var(--h) + 16px); margin: -8px -12px; padding: 8px 12px; border-radius: 8px; background: var(--warning-tint); color: var(--text-warning); font-size: 13px; }
.fx-text:is(.soft, .tall):not(.hint) { color: var(--subtle); }
.fx-text a { color: var(--link, var(--brand)); text-decoration: underline; }
.fx-line { border: 0; background: var(--hairline); }
.fx-set { border: 1px solid var(--line); border-radius: 8px; }
.fx-set legend { margin-left: 16px; padding: 0 6px; color: var(--subtle); font-size: 13px; font-weight: 500; line-height: 18px; }
.fx-btn { display: flex; align-items: center; justify-content: center; gap: 6px; padding: 0 10px; border-radius: 8px; background: var(--base); box-shadow: var(--ring), var(--lift); font-weight: 500; white-space: nowrap; transition: background-color 0.12s, transform 0.16s var(--ease); }
.fx-btn:hover { background: var(--tint); }
.fx-btn:active { transform: scale(0.98); }
`;

/** Tables, disks, tags and lists (ui/dialog/_table.scss, _tags.scss and ui/_menu.scss). */
const LISTS = `
.fx-table { display: flex; flex-direction: column; border-radius: 8px; overflow: hidden; box-shadow: 0 0 0 1px var(--hairline); }
.fx-table .rows { flex: 1; min-height: 0; overflow: auto; overscroll-behavior: contain; }
.fx-table :is(.head, .rows > div) { display: grid; }
.fx-table .head { flex: none; overflow: hidden; scrollbar-gutter: stable; background: var(--elevated); box-shadow: 0 1px var(--hairline); color: var(--subtle); font-size: 13px; font-weight: 500; line-height: 20px; }
.fx-table:not(.flags) .rows > div > span { padding-block: 9.5px; color: var(--subtle); }
.fx-table:not(.flags) .rows > div > span:first-child { color: inherit; font-weight: 500; }
.fx-table :is(.head, .rows > div) > span { min-width: 0; padding: 8px 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fx-table :is(.head, .rows > div) > span:first-child { padding-left: 20px; }
.fx-table :is(.head, .rows > div) > span:last-child { padding-right: 20px; }
.fx-table.flags :is(.head, .rows > div) { grid-template-columns: 216fr 120fr 173fr 84fr; align-items: center; }
.fx-table.flags .rows > div > span:first-child { overflow: visible; padding-block: 4px; }
.fx-table.flags .rows > div > span:first-child button { min-width: 50px; justify-content: center; }
.fx-table.flags .rows > div > span:first-child button:nth-of-type(2) { min-width: 91px; }
.fx-table.flags .rows > div > span:nth-child(3) { white-space: normal; }
.fx-table.flags .rows > div > span > span { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; }
.fx-disks { overflow: auto; border-radius: 8px; box-shadow: 0 0 0 1px var(--hairline); }
.fx-disks > span { display: flex; align-items: center; height: 40px; }
.fx-disks > span + span { border-top: 1px solid var(--hairline); }
.fx-disks > span[data-on=true] { background: var(--tint); }
.fx-disks button { height: 100%; }
.fx-disks .remove:disabled { opacity: 0.4; }
.fx-disks button:first-child { flex: 1; padding-left: 20px; text-align: left; }
.fx-disks .remove { flex: none; padding: 0 12px; }
.fx-tags { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-height: 36px; padding: 6px; border: 0; }
.fx-tags::before { content: ""; position: absolute; z-index: -1; inset: 10px 0 0; border-radius: 8px; background: var(--control); box-shadow: var(--ring); }
.fx-tags { isolation: isolate; padding-top: 11px; }
.fx-tags:focus-within::before { box-shadow: var(--ring-focus); }
.fx-tags legend { margin-left: -6px; font-weight: 500; line-height: 21px; }
.fx-tags .tag { display: inline-flex; align-items: center; gap: 6px; height: 24px; padding: 0 6px 0 8px; border-radius: 6px; background: var(--tint); font-size: 13px; font-weight: 500; }
.fx-tags .tag > i { width: 8px; height: 8px; border-radius: 50%; }
.fx-tags .tag > button { display: grid; color: var(--subtle); }
.fx-tags .tag > button:hover { color: var(--text); }
.fx-tags > input { width: 96px; height: 24px; padding: 0 6px; border: 0; background: none; color: var(--text); font-size: 13px; outline: none; }
.fx-tags .add { display: inline-flex; align-items: center; gap: 4px; height: 24px; padding: 0 8px 0 6px; border-radius: 6px; color: var(--subtle); font-size: 13px; font-weight: 500; outline: none; }
.fx-tags .add:hover { background: var(--tint); color: var(--text); }
.fx-list { position: absolute; z-index: 45; overflow: auto; overscroll-behavior: contain; padding: 6px; border-radius: 8px; background: var(--layer); box-shadow: var(--ring), var(--float); transition: opacity 0.15s var(--ease); }
@starting-style { .fx-list { opacity: 0; } }
.fx-list button { display: block; width: 100%; height: 33px; padding: 0 8px; border-radius: 6px; text-align: left; line-height: 33px; white-space: nowrap; outline: none; }
.fx-list button:is(:hover, :focus-visible, [aria-selected=true]) { background: var(--tint); }
`;

/** What only shows something: a task, a log or a request. */
const VIEWS = `
.fx-view { display: flex; flex-direction: column; gap: 16px; height: 100%; padding: 2px 18px 18px; }
.fx-view > .bar { flex: none; display: flex; align-items: center; gap: 8px; }
.fx-view > .bar > .lp-tabs { margin-right: auto; }
.fx-log { flex: 1; min-height: 0; overflow: auto; padding: 16px 20px; border-radius: 8px; box-shadow: var(--ring), var(--lift); font: 13px/24px var(--font-mono, ui-monospace, monospace); white-space: pre-wrap; overflow-wrap: anywhere; }
.fx-view.log > div > div:first-child > label { order: -1; margin-right: auto; }
.fx-pairs { flex: none; padding: 8px 0; border-radius: 8px; box-shadow: 0 0 0 1px var(--hairline); }
.fx-pairs > div { display: grid; grid-template-columns: 232px minmax(0, 1fr); align-items: center; min-height: 40px; padding: 4px 20px; }
.fx-pairs dt { font-weight: 500; }
.fx-pairs dd { margin: 0; color: var(--subtle); overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
`;

/** On a window too narrow for two columns, the fields stand under each other. */
const NARROW = `
@container (max-width: 700px) {
  .fx-window { width: 100% !important; }
  .fx-pairs > div { grid-template-columns: 104px minmax(0, 1fr); padding: 4px 16px; }
  .fx-window .fx-form { display: grid; grid-template-columns: 16px minmax(0, 1fr); align-items: center; gap: 0 8px; height: auto; padding: 4px 18px 20px; }
  .fx-form > * { position: relative; left: auto; top: auto; grid-column: 1 / -1; width: auto; }
  .fx-form > .fx-label { height: auto; margin-bottom: 8px; }
  .fx-form > :is(.fx-field, .fx-show, .fx-table, .fx-disks, .fx-tags, .fx-btn, .fx-tabs, .fx-text) { margin-bottom: 20px; }
  .fx-form > :is(.fx-tick, .fx-tick + .fx-label) { grid-column: auto; width: auto; margin-bottom: 14px; }
  .fx-form > .fx-tick { width: 16px; }
  .fx-form > .fx-tick + .fx-label { white-space: normal; }
  .fx-form > .fx-line { margin-bottom: 18px; }
  .fx-form > .fx-set { display: none; }
  .fx-form > :is(.fx-text, .fx-tags, .fx-disks) { height: auto; }
  .fx-form > .fx-text.label { margin-bottom: 8px; }
  .fx-form > .fx-text.note { white-space: pre-line; }
  .fx-form > .fx-text.hint { width: auto; margin-inline: 0; }
  .fx-form > .fx-show { height: auto; min-height: 21px; }
  .fx-form > .fx-label:has(+ .fx-show) { margin-bottom: 4px; }
  .fx-form > .fx-table { height: auto; max-height: 260px; }
  .fx-form > .fx-btn { justify-self: start; }
  .fx-table.flags { overflow-x: auto; }
  .fx-table.flags > * { min-width: 590px; }
}
@container (max-width: 700px) and (max-height: 700px) {
  .fx-mask.wizard::before { min-height: 16px; }
}
`;

/** The windows over the restyled demo, ported from src/styles/ui/dialog. */
export const WINDOW_CSS = `
@keyframes fx-line { from, to { box-shadow: 0 -1px var(--fill); padding-top: 8px; } }
@layer components { :where(.fx) {${FRAME}${FIELDS}${LISTS}${VIEWS}${NARROW}} }
`;
