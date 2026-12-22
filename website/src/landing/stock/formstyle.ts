const SPIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 14' fill='none' stroke='%23000' stroke-width='1.4'%3E%3Cpath d='M1 5l4-4 4 4M1 9l4 4 4-4'/%3E%3C/svg%3E") center / 10px 14px no-repeat`;

const DATE = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 18' fill='none' stroke='%23000'%3E%3Cpath d='M0.5 2.5H17.5V16.5H0.5ZM1 5.5H17M4.5 1V4M13.5 1V4M1 15.5H17M4 8.5H6M8 8.5H10M12 8.5H14M4 12.5H6M8 12.5H10M12 12.5H14' /%3E%3C/svg%3E") center / 18px no-repeat`;

/** A Proxmox window: its title bar, body and buttons. */
const FRAME = `
.fx-mask { position: absolute; z-index: 50; inset: 0; display: grid; place-items: center; background: var(--mask); }
.fx-window { display: flex; flex-direction: column; max-width: calc(100% - 20px); max-height: calc(100% - 8px); border: 1px solid #e1e1e1; border-radius: 4px; background: #f5f5f5; box-shadow: var(--shade); outline: none; }
.dark & .fx-window { border-color: #404040; background: #262626; }
.fx-window > header { flex: none; display: flex; align-items: center; gap: 6px; height: 35px; padding: 0 9px; color: var(--title); }
.fx-window h3 { flex: 1; min-width: 0; overflow: hidden; font-size: 15px; line-height: 18px; text-overflow: ellipsis; white-space: nowrap; }
.fx-window .st-tabs { gap: 10.5px; padding: 0 11px; background: none; }
.fx-window .st-tabs button { padding: 0 7px; white-space: nowrap; }
.fx-window .fx-body { flex: 0 1 auto; min-height: 0; overflow: hidden auto; background: var(--panel); }
.fx-window .st-tabs + .fx-body { box-shadow: 0 -1px var(--line); }
.fx-foot { flex: none; display: flex; align-items: center; gap: 6px; height: 36px; padding: 0 6px; border-radius: 0 0 4px 4px; background: var(--foot); }
.fx-foot .st-btn.inline { min-width: 75px; }
.fx-foot .st-btn.primary { min-width: 75px; }
`;

const FIELDS = `
.fx-form { position: relative; height: var(--h); }
.fx-form > * { position: absolute; left: calc(var(--x) - 1px); top: var(--y); width: var(--w); height: var(--h); margin: 0; }
.fx-label { padding-top: 3.5px; color: var(--label); white-space: nowrap; }
.fx-label.tall { white-space: normal; }
.fx-label.right { padding-right: 5px; text-align: right; }
.fx-tick + .fx-label { cursor: pointer; }
.fx-tick:is(.radio, .side) + .fx-label { padding-top: 0; }
.fx-form :is(.fx-label, .fx-field, .fx-tick).off { opacity: 0.3; }
.fx-field { display: flex; align-items: center; border: 1px solid var(--field-line); background: var(--field); }
.fx-field:is(:focus-within, .open) { border-color: var(--main-line); }
.fx-field:has([aria-invalid=true]) { border-color: #cf4c35; }
.fx-field :is(input, textarea) { flex: 1; min-width: 0; height: 100%; padding: 1px 6px 0; border: 0; background: none; font: inherit; color: inherit; outline: none; user-select: text; }
.fx-field.area { align-items: stretch; }
.fx-field textarea { padding-top: 4px; resize: none; }
.fx-field.pick > button:first-child { flex: 1; min-width: 0; height: 100%; padding: 1px 0 0 6px; outline: none; }
.fx-field.pick > button > span:first-child { display: block; overflow: hidden; white-space: nowrap; }
.fx-field.pick > .empty { color: gray; }
.fx-field .arrow { flex: none; position: relative; width: 19px; height: 16px; margin-left: -19px; pointer-events: none; }
.fx-field.pick > button:first-child { padding-right: 20px; }
.fx-field .arrow.date { width: 21px; height: 22px; margin-left: -21px; }
.fx-field .arrow.date::before { content: ""; position: absolute; inset: 0; background: #a0a0a0; mask: ${DATE}; }
.fx-field .clear { flex: none; display: grid; place-items: center; width: 18px; height: 100%; margin: 0 19px 0 -37px; }
.fx-field.pick:has(.clear) > button:first-child { padding-right: 38px; }
.fx-field .spin { position: relative; flex: none; width: 20px; height: 100%; }
.fx-field .spin::before { content: ""; position: absolute; inset: 0; background: #b0b0b0; mask: ${SPIN}; pointer-events: none; }
.dark & .fx-field .spin::before { background: #595959; }
.fx-field .spin button { display: block; width: 100%; height: 50%; }
.fx-tick input { appearance: none; position: absolute; inset: 0; margin: 0; border: 1px solid #a8a8a8; background: none; outline-offset: 1px !important; }
.fx-tick:not(.radio) input { inset: 1px; }
.fx-tick.radio input { border-radius: 50%; }
.fx-tick > .st-fa { display: none; }
.fx-tick:not(.radio) input:checked::after { content: ""; position: absolute; left: 1px; top: 1px; width: 10px; height: 5px; border: solid #a0a0a0; border-width: 0 0 1.5px 1.5px; rotate: -45deg; }
.fx-tick.radio input:checked::after { content: ""; position: absolute; inset: 2px; border-radius: 50%; background: #999; }
.fx-show { padding-top: 3.5px; overflow: hidden; white-space: pre-line; overflow-wrap: anywhere; user-select: text; }
.fx-text { white-space: pre-line; }
.fx-text:is(.note, .head):not(.tall) { width: auto; white-space: nowrap; }
.fx-text.label { width: auto; color: var(--label); white-space: nowrap; }
.fx-text.soft { padding-top: 3.5px; }
.fx-text.hint.tall { padding-top: 2px; }
.fx-text.hint { background: #ffc; color: #000; line-height: 17px; }
.fx-text:has(a) { padding-top: 2px; line-height: 17px; }
.fx-text a { color: #00e; text-decoration: underline; }
.fx-line { border: 0; background: #999; }
.dark & .fx-line { background: #f0f0f0; }
.fx-set { border: 1px solid var(--line); }
.fx-set legend, .fx-tags legend { margin-left: 5px; padding: 0 4px; line-height: 16px; }
.fx-btn { display: flex; align-items: center; justify-content: center; gap: 6px; border-radius: 3px; border: 1px solid var(--main-line); background: var(--main); color: #fff; font-size: 12px !important; white-space: nowrap; }
.fx-btn:hover { background: var(--main-over); }
.fx-btn:active { background: var(--main-line); }
.fx-tabs .st-tabs { height: 100%; padding: 0; }
.fx-window .st-seg .st-btn[aria-pressed=true] { background: #235d88 !important; border-color: #235d88; }
.dark & .fx-window .st-seg .st-btn[aria-pressed=true] { background: #003a63 !important; border-color: #003a63; }
`;

const LISTS = `
.fx-table { display: flex; flex-direction: column; border: 1px solid var(--line); overflow: hidden; }
.fx-table .rows { flex: 1; min-height: 0; overflow: auto; }
.fx-table :is(.head, .rows > div) { display: grid; }
.fx-table.flags .head { overflow: hidden; scrollbar-gutter: stable; }
.fx-table .head { flex: none; border-bottom: 1px solid var(--line); color: var(--label); }
.fx-table .head > span { padding: 6px 10px 5px; border-right: 1px solid var(--line); }
.fx-table .rows > div { border-bottom: 1px solid var(--line); }
.fx-table .rows > div:nth-child(even) { background: var(--alt); }
.fx-table .rows > div:hover { background: var(--over); }
.fx-table :is(.head, .rows > div) > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fx-table .rows > div > span { padding: 5px 10px 2px; }
.fx-table.flags :is(.head, .rows > div) { grid-template-columns: 200fr 100fr 314fr 105fr; }
.fx-table.flags .rows > div > span { padding: 7px 10px 5px; line-height: 15px; }
.fx-table.flags .rows > div > span:first-child { padding-block: 6px; overflow: visible; }
.fx-table.flags .rows > div > span:nth-child(3) { white-space: normal; }
.fx-table.flags .rows .st-btn { min-width: 48px; }
.fx-table.flags .rows .st-btn:nth-child(2) { min-width: 90px; }
.fx-table.off { opacity: 0.3; }
.fx-table.off .rows { background: none; }
.fx-table .rows > p { padding: 12px 10px; color: gray; }
.fx-table.off :is(.head, .rows > div) > span:first-child::before { content: ""; display: block; width: 13px; height: 13px; margin: 0 -5px; border: 1px solid #a8a8a8; }
.fx-disks { overflow: auto; border: 1px solid var(--line); }
.fx-disks > span { display: flex; align-items: center; height: 26px; border-bottom: 1px solid var(--line); }
.fx-disks > span[data-on=true] { background: var(--pick); }
.fx-disks button { height: 100%; }
.fx-disks .remove:disabled { opacity: 0.5; }
.fx-disks button:first-child { flex: 1; padding: 0 10px; }
.fx-disks .remove { flex: none; width: 24px; color: var(--icon); }
.fx-tags { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; padding: 0 7px 6px; border: 1px solid var(--line); color: gray; }
.fx-tags legend { margin-left: -4px; color: var(--text); }
.fx-tags .tag { display: inline-flex; align-items: center; gap: 5px; height: 20px; padding: 0 5px; border-radius: 3px; background: var(--btn); color: var(--text); }
.fx-tags .tag > i { width: 10px; height: 10px; border-radius: 5px; }
.fx-tags > input { width: 90px; height: 22px; padding: 0 5px; border: 1px solid var(--main-line); background: var(--field); color: var(--text); font: inherit; outline: none; }
.fx-tags .add { display: grid; place-items: center; width: 24px; height: 24px; border: 1px solid var(--btn-line); border-radius: 3px; background: var(--btn); color: var(--btn-icon); }
.fx-list { position: absolute; z-index: 60; overflow: auto; border: 1px solid var(--line); background: var(--menu); box-shadow: var(--shade); }
.fx-list button { display: block; width: 100%; height: 22px; padding: 0 6px; line-height: 22px; white-space: nowrap; outline: none !important; }
.fx-list button:is(:hover, :focus) { background: var(--menu-over); }
.fx-list button[aria-selected=true] { background: var(--pick); }
.fx-view { display: flex; flex-direction: column; height: 100%; }
.fx-view .st-bar { gap: 8.5px; border-top: 1px solid var(--line); }
.fx-view > .st-tabs { border: 0; background: #f5f5f5; }
.dark & .fx-view > .st-tabs { background: #262626; }
.fx-rows { border-top: 1px solid var(--line); }
.fx-rows > div { display: grid; grid-template-columns: 130px minmax(0, 1fr); min-height: 25px; border-bottom: 1px solid var(--line); }
.fx-rows > div:nth-child(even) { background: var(--alt); }
.fx-rows span { padding: 5px 10px 2px; overflow-wrap: anywhere; user-select: text; }
`;

/** The windows over the stock demo, measured from a running 9.3.1. */
export const FORM_CSS = `@layer components { :where(.st) {${FRAME}${FIELDS}${LISTS}} }`;
