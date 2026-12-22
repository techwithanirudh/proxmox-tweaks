/** The stock look's buttons, fields, menus, tables, summaries and windows. */
export const PARTS = `
.st-btn { flex: none; display: inline-flex !important; align-items: center; justify-content: center; height: 24px; padding: 3px; border: 1px solid var(--btn-line); border-radius: 3px; background: var(--btn); color: var(--btn-text); font-size: 12px !important; line-height: 16px !important; white-space: nowrap; }
.st-btn .st-fa { width: 16px; color: var(--btn-icon); }
.st-btn .own { height: 14px; }
.st-btn .text { padding: 0 5px; }
.st-btn > button { display: inline-flex; align-items: center; height: 16px; }
.st-btn:is(button):not(:disabled):hover, .st-btn:is(span):not(.off):hover { background: var(--btn-over); }
.st-btn:is(button):not(:disabled):active, .st-btn.open, .st-btn[aria-pressed=true] { background: var(--btn-on) !important; border-color: var(--btn-on-line); }
.st-btn:disabled, .st-btn.off { opacity: 0.5; }
.st-btn .arrow, .st-field .arrow { flex: none; position: relative; width: 16px; height: 16px; }
.st .arrow::before { content: ""; position: absolute; left: 4px; top: 2.5px; width: 7px; height: 7px; border: solid #c0c0c0; border-width: 0 1.5px 1.5px 0; rotate: 45deg; }
.st-btn.split > button + button { margin-left: 2px; padding-left: 1px; border-left: 1px solid var(--btn-line); }
.st-btn.inline { background: var(--in); border-color: var(--in-line); color: var(--in-text); }
.st-btn.inline .st-fa { color: var(--in-icon); }
.st-btn.inline[aria-pressed=true] { background: var(--in-on) !important; }
.dark .combo .arrow::before { border-color: #595959; }
.dark .st-field.spin::after { background: #595959; }
.st-btn.primary { background: var(--main); border-color: var(--main-line); color: #fff; }
.st-btn.primary .st-fa { color: #fff; }
.st-btn.primary:not(:disabled):hover { background: var(--main-over); }
.st-btn.primary:not(:disabled):active { background: var(--main-line) !important; }
.st-btn.account { background: rgb(70 77 77) !important; border-color: rgb(171 186 186); color: #fff; }
.st-btn.account .st-fa { color: #fff; }
.st-btn.gear { padding: 2.5px; }
.st-seg { flex: none; display: inline-flex; }
.st-seg .st-btn + .st-btn { padding-left: 2px; border-left: 0; border-radius: 0 3px 3px 0; }
.st-seg .st-btn:not(:last-child) { border-radius: 3px 0 0 3px; }
.st-seg .st-btn + .st-btn:not(:last-child) { border-radius: 0; }

.st-field { display: flex; align-items: center; width: 100%; height: 24px; border: 1px solid var(--field-line); background: var(--field); }
.st .combo { padding: 0 3px 0 6px; }
.st .combo > span { flex: 1; }
.st-field input, .st-field.area { min-width: 0; width: 100%; height: 22px; padding: 1px 6px 0; background: none; font: inherit; color: inherit; outline: none; user-select: text; }
.st-field.area { height: 61px; border: 1px solid var(--field-line); resize: none; background: var(--field); }
.st-field:focus-within { border-color: var(--main-line); }
.st-field:has(input:required:invalid) { border-color: #cf4c35; }
.st ::placeholder { color: gray; opacity: 1; }
.st-field .trigger { width: 18px; height: 18px; margin-right: 3px; color: #808080; }
.st-field.spin::after { content: ""; flex: none; width: 10px; height: 14px; margin-right: 6px; background: #b0b0b0; mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 14' fill='none' stroke='%23000' stroke-width='1.4'%3E%3Cpath d='M1 5l4-4 4 4M1 9l4 4 4-4'/%3E%3C/svg%3E"); }
.st .label { flex: none; color: var(--label); }
.st-named { flex: none; display: inline-flex; align-items: center; gap: 5px; }
.st-named .label { flex: 1 0 auto; }
.st-named .st-field { flex: 0 1 200px; }
.st-named.off .label { opacity: 0.5; }
.st-named.date .st-field { flex: 0 1 170px; }
.label + .st-named { margin-left: 9px; }
.st-bar:has(.time.off) .off .st-field { opacity: 0.13; }
.st-named.off .st-field { opacity: 0.25; pointer-events: none; }
.st-named.time { margin-left: -10px; }
.st-check { color: var(--label); flex: none; display: inline-flex; align-items: center; gap: 5px; cursor: pointer; }
.st-check > i, .st-box { flex: none; position: relative; display: inline-block; width: 13px; height: 13px; border: 1px solid #a8a8a8; vertical-align: -2px; }
.st-check input:checked + i::after, .st-box[data-on=true]::after { content: ""; position: absolute; left: 1px; top: 1px; width: 10px; height: 5px; border: solid #a0a0a0; border-width: 0 0 1.5px 1.5px; rotate: -45deg; }
.st-check input:focus-visible + i { outline: 1px solid var(--main-line); }

.st-menu { position: absolute; z-index: 40; top: 100%; left: 0; min-width: max(100%, 121px); border: 1px solid #e1e1e1; background: linear-gradient(#e1e1e1 0 0) 26px 0 / 1px 100% no-repeat var(--menu); box-shadow: #888 0 6px 6px -2px; color: var(--text); font-size: 13px; outline: none; }
.dark .st-menu { border-color: #595959; background-image: linear-gradient(#595959 0 0); box-shadow: 0 0 10px #000; }
.st-btn.account + .st-menu { right: -6px; left: auto; }
.st-titlebar .edge .st-menu { right: -81px; left: auto; }
.st-btn.open:not(.account) { border-color: var(--main-line); box-shadow: inset 0 0 0 1px var(--main-line); }
.st-menu button { display: flex; align-items: center; width: 100%; height: 24px; padding: 0 5px 0 0; white-space: nowrap; }
.st-menu .icon { display: grid; place-items: center; width: 20px; height: 24px; margin-right: 11px; color: #808080; }
.dark .st-menu .icon { color: #e6e6e6; }
.st-menu button:not(:disabled):is(:hover, :focus) { background: var(--menu-over); }
.st-menu button:disabled { opacity: 0.5; }
.st-menu hr { margin: 2px 0; border-color: #e1e1e1; }
.dark .st-menu hr { border-color: #666; }
.st-menu.list { background: var(--menu); }
.st-menu.list button { height: 22px; padding: 0 6px; }
.st-menu.list [aria-selected=true] { background: var(--pick); }

.st-bar { flex: none; display: flex; align-items: center; height: 37px; padding: 0 9px 0 8px; border-bottom: 1px solid var(--line); white-space: nowrap; }
.st-bar .room { flex: 1; min-width: 0; }
.st-bar .tools { display: flex; align-items: center; gap: 8.5px; }
.st-bar.over { padding: 0; }
.st-bar.over .flex-1 { min-width: 50px; }
.st-bar { max-height: 100%; }
.st-bar .tools > .label { margin: 0 5px 0 4px; color: var(--bar-text); }
.st-bar.over .room { overflow-x: clip; }
.st-bar .tools > * { flex-shrink: 0; }
.st-bar .more { flex: none; position: relative; width: 24px; height: 24px; }
.st-bar .more::before { content: ""; position: absolute; left: 10px; top: 7px; width: 10px; height: 10px; border: solid #b0b0b0; border-width: 0 1.5px 1.5px 0; rotate: 135deg; }
.st-bar .more.right::before { left: 2px; rotate: -45deg; }
.st-bar .more:disabled { opacity: 0.4; }
.st-bar .line { align-self: center; width: 1px; height: 14px; background: var(--line); }
.st-split { min-width: 0; min-height: 0; display: flex; flex-direction: column; }
.st-split.across { flex-direction: row; }
.st-split.grey { background: var(--split); }
.st-panel { position: relative; min-width: 0; min-height: 0; display: flex; flex-direction: column; overflow: hidden; background: var(--panel); }
.st-panel.framed { border: 1px solid var(--line); margin: 10px; }
.framed .st-row:first-child { min-height: 26px; }
.framed .st-cell:first-child { padding-left: 13px; }
.st-title { flex: none; display: flex; justify-content: space-between; box-sizing: border-box; height: 37px; padding: 9px 10px 0; border-bottom: 1px solid var(--line); background: var(--title-bg); color: var(--title); font-size: 15px; line-height: 18px; }
.st-title + .st-bar { border-top: 0; }
.st-text { padding: 5px 4px; }
.st-hint { padding: 10px; color: gray; }
.st-note { padding: 30px 10px; font-size: 22.5px; line-height: 30px; font-weight: 700; }
.st-badge { display: flex; flex: 1; flex-direction: column; align-items: center; justify-content: center; gap: 4px; padding-bottom: 4px; font-size: 15px; }
.st-badge .st-fa { font-size: 60px; }
.st-editor { flex: 1; padding: 2px 6px; border: 1px solid var(--line); background: var(--panel); color: inherit; font: 13px/15px monospace; resize: none; outline: none; user-select: text; }
.st-editor:focus { border-color: var(--main-line); }
.st-mask { position: absolute; z-index: 20; inset: 0; background: var(--mask); }
.st-mask.why { display: grid; place-items: center; }
.st-mask.why.under { top: 37px; }
.st-mask.why p { padding: 17px 18px; border-radius: 3px; background: var(--mask-box); color: var(--mask-text); }

.st-grid { flex: 1; min-height: 0; overflow: auto; outline: none; }
.st-row { display: grid; min-height: 25px; }
.st-row:not(.head) { border-top: 1px solid var(--line); cursor: default; }
.st-row.head + .st-row:not(.head), .st-grid > .st-row:first-child:not(.head) { margin-top: -1px; border-top-color: transparent; }
.st-group + .st-row { margin-top: -1px; border-top-color: transparent !important; }
.st-grid > .st-row:last-child:not(.head) { border-bottom: 1px solid var(--line); }
.st-row:where(:nth-child(even of .st-row:not(.head))):not(.head) { background: var(--alt); }
:where(.plain) .st-row:not(.head) { background: none; }
.st-row.warning:not(.head), .st-cell.warning { background: var(--warn-row); }
.st-row.failed:not(.head) { background: var(--fail-row); }
.st-row:not(.head):hover { background: var(--over); }
.st-row[aria-selected=true]:not(.head) { background: var(--pick); }
.st-cell { min-width: 0; overflow: hidden; padding: 5px 10px 2px; line-height: 17px; text-overflow: ellipsis; white-space: nowrap; }
.st-cell.icon { text-overflow: clip; }
.st-cell.lines { padding-top: 6px; line-height: 15px; white-space: pre; }
.st-cell.wrap { padding-top: 6px; line-height: 15px; white-space: normal; }
.rules .st-row:not(.head) .st-cell:not(:last-child) { border-right: 1px solid var(--line); }
.st-cell.right { text-align: right; }
.st-cell.center { text-align: center; }
.st-cell > .st-fa { margin-right: 3.6px; font-size: 13px; }
.st-cell.warning > .st-fa { margin: 0 0 0 4px; }
.icons .st-cell:first-child { padding-left: 3px; }
.icons .st-cell:first-child > .st-fa { width: 18px; margin-right: 10px; font-size: 14px; }
.icons .st-cell:first-child > .own { width: 16px; height: 16px; margin-right: 11px; }
.st-cell.center > .st-fa { margin: 0; }
.drag .st-row:not(.head) .st-cell:first-child > .st-fa { margin: 0 13px 0 3px; }
.tall .st-row:not(.head) { min-height: 26.5px; }
.tall .st-row:not(.head) .st-cell { padding-top: 6px; }
.st-cell .st-type { width: 21px; margin-right: 9px; vertical-align: -1px; }
.st-row.head { position: sticky; z-index: 2; top: 0; background: var(--panel); color: var(--label); border-bottom: 1px solid var(--line); }
.head .st-cell { padding: 0; border-right: 1px solid var(--line); }
.head .st-cell > button { display: flex; align-items: center; gap: 3px; width: 100%; height: 100%; min-height: 29px; padding: 0 10px; }
.head .st-cell.right > button { justify-content: flex-end; padding-right: 23px; }
.head .st-cell.center > button { justify-content: center; }
.head .st-cell[data-on=true] { background: var(--sorted); }
.head .st-cell.over { height: 30px; padding: 6px 10px 0; border-bottom: 1px solid var(--line); text-align: center; }
.head .st-fa { margin: 0 auto; font-size: 13px; translate: -3px; }
.head .sort { flex: none; opacity: 0.6; }
.st-group { display: flex !important; align-items: center; gap: 6px; width: 100%; height: 31px; padding: 1px 4px 0; border-bottom: 1px solid var(--line); background: var(--group); color: var(--group-text) !important; }
.st-row:not(.head) + .st-group { height: 31px; border-top: 1px solid var(--line); }
.soft .st-group { background: none; color: gray !important; }
.st-group > i { flex: none; position: relative; width: 11px; height: 11px; border: 1px solid #999; }
.st-group > i::before, .st-group > i[data-shut=true]::after { content: ""; position: absolute; inset: 4px 2px; height: 1px; background: #808080; }
.st-group > i[data-shut=true]::after { rotate: 90deg; }
.st-grid .empty { padding: 10px; color: gray; }
.st-acts { float: right; display: inline-flex; gap: 6px; margin-right: 17px; color: var(--icon); }
.st-tags { display: inline-flex; margin-left: 5px; }
.st-titlebar .st-tags { margin: 0; }
.st-tags > span { margin: 0 1px; padding: 1px 6px; border-radius: 3px; line-height: 15px; }
.st-tags.dots { margin-left: 4px; }
.st-tags.dots > span { width: 12px; height: 12px; padding: 0; border-radius: 6px; }
.dark .st-tags > span { outline: 1px solid rgb(51 51 51 / 0.3); }

.tree > .st-row:not(.head) { border: 0 !important; min-height: 24px; margin: 0; }
.tree .st-row:not(.head, [aria-selected=true], :hover) { background: none; }
.tree .st-row:not(.head) .st-cell:first-child { display: flex; align-items: center; padding: 0 10px 0 4px; }
.tree .st-cell:first-child > .st-fa { width: 16px; margin: 0 12px 0 -2px; font-size: 16.25px; }
.tree .st-cell:first-child > .now { margin: 0 9px 0 -4px; }
.flat .elbow::before, .flat .elbow::after { display: none; }
.st-cell .elbow { flex: none; align-self: stretch; position: relative; width: 16px; }
.st-cell .elbow.through::before { content: ""; position: absolute; left: 5px; top: 0; bottom: 0; border-left: 1px dotted #999; }
.st-cell .elbow.end::after { content: ""; position: absolute; left: 5px; top: 0; width: 5px; height: 50%; border: dotted #999; border-width: 0 0 1px 1px; }
.st-cell .elbow > button { position: absolute; z-index: 1; left: 0; top: calc(50% - 5px); width: 11px; height: 11px; background: var(--side); }
.st-cell .elbow > button::before, .st-cell .elbow > button[data-shut=true]::after { content: ""; position: absolute; left: 1.5px; top: 5px; width: 8px; height: 1px; background: #808080; }
.st-cell .elbow > button[data-shut=true]::after { rotate: 90deg; }

.st-summary { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.st-summary > .st-bar { gap: 5.5px; padding-right: 9px; }
.st-summary .scroll { scrollbar-width: none; flex: 1; min-height: 0; overflow-y: auto; padding: 10px 10px 0; }
.st-box-panel { min-width: 0; margin-bottom: 10px; }
.st-box-panel > header { display: flex; align-items: center; gap: 6px; height: 36px; padding: 0 10px; background: var(--title-bg); color: var(--title); }
.st-box-panel h3 { flex: 1; font-size: 15px; line-height: 18px; font-variant-numeric: tabular-nums; }
.st-box-panel > .body, .st-plot { position: relative; box-sizing: border-box; border: 1px solid var(--line); background: var(--panel); }
.st-box-panel .os { font-size: 15px; }
.st-box-panel .os .own { width: 14px; height: 14px; margin-right: 4px; vertical-align: -2px; }
.st-box-panel .os .st-fa:last-child { margin-left: 12px; font-size: 17px; vertical-align: -1px; }
.st-box-panel .edit + .st-tool { margin: 0 5px 0 4px; }
.st-tool { flex: none; width: 16px; height: 16px; }
.st-tool { opacity: 0.65; }
.st-tool:not(:disabled):hover { opacity: 1; }
.st-tool:disabled { opacity: 0.25; }
.st-legend { display: inline-flex; border: 1px solid #ccc; border-radius: 3px; background: var(--panel); color: #666; }
.dark .st-legend { border-color: var(--line); color: var(--text); }
.st-legend button { display: flex; align-items: center; gap: 6px; height: 23px; padding: 0 10px 0 8px; }
.st-legend button + button { border-left: 1px solid #ccc; }
.dark .st-legend button + button { border-color: var(--line); }
.st-legend button[aria-pressed=false] { opacity: 0.4; }
.st-legend i { width: 10px; height: 10px; border-radius: 5px; }
.st-plot { height: 318px; }
.st-plot svg { display: block; }
.st-plot text { fill: var(--text); font-size: 13px; }
.st-plot .title { font-size: 16px; }
.st-plot .lines { stroke: var(--plot); }
.st-plot .axis { stroke: var(--axis); fill: none; }
.st-tip { position: absolute; top: 40px; z-index: 3; padding: 4px 6px; border: 1px solid var(--line); background: var(--panel); box-shadow: 0 1px 4px rgb(0 0 0 / 0.3); white-space: nowrap; pointer-events: none; }

.st-info { position: relative; display: flex; justify-content: space-between; gap: 12px; min-height: 24px; }
.st-info.meter { min-height: 29px; }
.st-info > .name { flex: none; }
.st-info > .name + span { min-width: 0; text-align: right; overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
.st-info > .name .st-fa { width: 18px; margin-right: 2px; }
.st-info > .name .own { width: 16px; height: 16px; margin: 0 4.5px 0 3px; }
.st-info > i { position: absolute; left: 0; right: 0; top: 19px; height: 5px; background: var(--track); }
.st-info > i b { display: block; height: 100%; background: var(--bar); }
.st-node-status { display: grid; grid-template-columns: 1fr 1fr; gap: 15px 20px; padding: 15px 14px 0 15px; }
.st-node-status > div > :not(.meter) { min-height: 29px; }
.st-facts { padding: 20px 15px 0; }
.st-repos { white-space: nowrap; }
.st-repos .st-fa { margin-right: 4px; font-size: 17px; vertical-align: -1.5px; }
.st-repos .st-fa:last-child { margin: 0; font-size: 14px; vertical-align: 0; }
.st-pair { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.st-guest { padding: 22px 25px; }
.st-guest .st-info { min-height: 23px; }
.st-guest .meter { min-height: 28px; }
.st-guest .gap { height: 11px; }
.st-notes { padding: 20px 9px; user-select: text; }
.st-notes a, .st-support a { color: var(--link); text-decoration: underline; }
.st-notes b { font-weight: 700; }
.st-box-panel .edit .st-fa { font-size: 16px; }
.st-storage { padding: 30px 29px 0; }
.st-storage .gap { height: 10px; }
.pool.st-row { grid-template-columns: 150px 1fr; padding: 5px 10px 0; border: 0; }
.st-health h4 { margin-bottom: 14px; font-size: 15.2px; line-height: 17px; font-weight: 700; text-align: center; }
.st-health .body { display: flex; }
.st-health .body:has(.nodes) { padding: 0 10px; }
.st-health .half { flex: 1; padding: 25px 10px 0; text-align: center; }
.st-health .huge { font-size: 65px; margin: 1px 0 16px; }
.st-health .count { display: flex; justify-content: space-between; width: 150px; margin: 0 auto; font-size: 16px; line-height: 34px; }
.st-health .count .st-fa { width: 15px; font-size: 1em; }
.st-health .nodes h4 { margin-bottom: 24px; }
.st-health .guests { flex: 0 0 54.2%; padding: 18px 0 0; }
.st-health .guests + .guests { flex-basis: 40.8%; }
.st-health .guests h4 { margin-bottom: 19px; font-size: 16.4px; }
.st-health .guests .count { width: 69%; font-size: 14px; line-height: 21px; }
.st-health .guests + .guests .count { width: 83%; }
.st-health .gauge { flex: 1; padding-top: 19px; text-align: center; }
.st-health .gauge h4 { margin-bottom: 4px; }
.st-health .gauge svg { margin: 0 auto; }
.st-health .gauge path { fill: none; stroke-width: 26; }
.st-health .track { stroke: var(--track); }
.st-health .fill { stroke: var(--bar); }
.st-health .gauge text { fill: var(--text); font-size: 24px; }

.st-log { flex: 1; min-height: 0; overflow: auto; padding: 1px 5px; font: 12px/16px monospace; outline: none; user-select: text; }
.st-log.firewall { padding-top: 5px; font: 11px/16px tahoma, arial, verdana, sans-serif; }
.st-log p { white-space: pre-wrap; }
.st-log .warning { color: var(--log-warn); }
.st-monitor { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.st-monitor pre { flex: 1; min-height: 0; overflow: auto; padding: 10px 0 0; font: 13px/17px monospace; user-select: text; }
.st-monitor input { display: block; width: 100%; height: 24px; padding: 0 6px; border: 1px solid var(--field-line); background: var(--field); color: inherit; font: inherit; outline: none; }
.st-monitor input:focus { border-color: var(--main-line); }
.st-vnc { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; position: relative; z-index: 0; gap: 11.5px; padding-top: 9px; background: #494949; color: #fff; font-size: 20px; line-height: 22px; font-weight: 400; }
.st-vnc::before { content: ""; position: absolute; z-index: -1; inset: 0; background: #313131; border-bottom-right-radius: 800px 600px; }
.st-vnc.lxc::before { background: #000; border-radius: 0; }
.st-vnc .control { position: absolute; left: 0; top: calc(50% - 94px); display: grid; gap: 10px; width: 55px; height: 189px; padding: 9px 10px; background: #4b4b4b; box-shadow: 6px 6px 0 rgb(0 0 0 / 0.5); }
.st-vnc .control strong { height: 34px; border-bottom: 1px solid #6e6e6e; color: #008000; font: 700 12px/10px "Arial Black", arial, sans-serif; text-shadow: 1px 1px #000; }
.st-vnc .control b { display: block; color: #ff0; font-size: 14px; }
.st-vnc .control button { display: grid; place-items: center; width: 34px; height: 34px; padding: 0; border: 1px solid #6e6e6e; background: none; box-shadow: none; }
.st-vnc .control button:hover { background: #5c5c5c; }
.st-vnc > button { padding: 8px; background: #4b4b4b; box-shadow: 4px 4px 0 rgb(0 0 0 / 0.5); }
.st-vnc > button > span { display: flex; align-items: center; gap: 9px; padding: 10px 30px 11px 34px; border: 1px solid #262626; border-bottom-width: 2px; }
.st-vnc .st-fa { font-size: 21px; }
.st-ceph { flex: 1; position: relative; min-height: 0; overflow: hidden; display: grid; place-items: center; }
.st-ceph .behind { position: absolute; inset: 10px 10px auto; opacity: 0.1; pointer-events: none; }
.dark .st-ceph .behind { opacity: 0.3; }
.dark .st-ceph > .ask { background: var(--panel); box-shadow: 0 0 6px 1px #000; }
.st-ceph .body { display: grid; grid-template-columns: 1fr 2fr; }
.st-ceph .body:has(> h4) { grid-template-columns: repeat(3, 1fr); }
.st-ceph .body h4 { padding-top: 17px; font-size: 15.2px; font-weight: 700; text-align: center; }
.st-ceph .body .st-fa { display: block; margin-top: 26px; font-size: 65px; }
.st-ceph .body .st-grid { height: 168px; margin: 10px; border: 1px solid var(--line); }
.st-ceph .body p { padding: 38px 19px 0; }
.st-ceph > .ask { position: relative; display: grid; gap: 18px; padding: 24px 6px 6px; background: var(--btn); border-radius: 3px; }
.st-ceph .ask p { padding: 0 5px; }
.st-ceph .st-btn { justify-content: center; }
.st-support { padding: 20px 10px; user-select: text; }
.st-support h1 { margin-bottom: 9px; font-size: 26px; line-height: 32px; font-weight: 700; }

.st-mask.over { z-index: 50; display: grid; place-items: center; }
.st-dialog { display: flex; flex-direction: column; width: 760px; max-width: calc(100% - 20px); height: 570px; max-height: calc(100% - 20px); border: 1px solid #e1e1e1; border-radius: 4px; background: #f5f5f5; box-shadow: var(--shade); }
.dark .st-dialog { border-color: #404040; background: #262626; }
.st-dialog > header { flex: none; display: flex; align-items: center; justify-content: space-between; height: 34px; padding: 0 9px; color: var(--title); }
.st-dialog h3 { font-size: 15px; }
.st-dialog > .st-tabs { gap: 10.5px; padding: 0 11px; }
.st-dialog > .st-tabs button { padding: 0 7px; }
.st-dialog .form { flex: 1; min-height: 0; overflow: auto; display: flex; flex-direction: column; margin: 0 1px; padding: 10px; border-top: 1px solid var(--line); background: var(--panel); }
.st-dialog .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
.st-dialog .column { display: flex; flex-direction: column; gap: 5px; }
.st-dialog .line { display: flex; min-height: 24px; }
.st-dialog .line .st-field { align-self: center; }
.st-dialog .line .label, .st-dialog .line .st-check > span { width: 105px; padding-top: 3.5px; color: var(--label); }
.st-dialog .form > .column .label, .st-dialog .pair ~ .pair .column:last-child .label { width: 125px; }
.st-dialog .pair ~ .column { margin-top: 10px; }
.st-dialog .line .st-check { gap: 0; align-items: flex-start; }
.st-dialog .line .st-check > i { margin: 5px 0 0 1px; }
.st-dialog .form hr { margin: 10px 0 9px; border-color: #999; }
.dark .st-dialog .form hr { border-color: #f0f0f0; }
.st-dialog fieldset { display: flex; align-items: center; gap: 7px; margin-top: 7px; padding: 0 7px 6px; border: 1px solid var(--line); color: gray; }
.st-dialog legend { margin-left: -4px; padding: 0 5px; color: var(--text); }
.st-dialog > footer { flex: none; display: flex; align-items: center; gap: 6px; height: 36px; padding: 0 6px; background: var(--foot); border-radius: 0 0 4px 4px; }
.st-dialog > footer .st-btn.inline { min-width: 75px; }
.st-dialog > footer .st-btn.primary { min-width: 60px; justify-content: center; }
`;
