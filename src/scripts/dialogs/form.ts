import { isCheckbox, listOf } from "../lib/ext.ts";
import { english } from "../lib/wording.ts";

/**
 * Proxmox builds forms from two columns that fill up one by one. Ours read left to right in a grid,
 * checkboxes come last, and fields that belong together get a heading.
 */
const GROUPS: { title: string; names: string[]; only?: RegExp }[] = [
  { names: ["onboot", "order", "up", "down"], title: "Start and shutdown" },
  {
    names: ["password", "confirmpw", "ssh-public-keys", "file"],
    title: "Sign-in",
  },
  { names: ["firstname", "lastname", "email"], title: "Contact details" },
  {
    names: ["server1", "server2", "port", "mode", "verify"],
    only: /LDAP|AD/,
    title: "Connection",
  },
  {
    names: ["server", "mode", "port", "authentication", "username", "password"],
    only: /Smtp/,
    title: "Mail server",
  },
  { names: ["cidr", "gateway", "cidr6", "gateway6"], title: "Addresses" },
  {
    names: ["vendor-id", "device-id", "sub-vendor-id", "sub-device-id"],
    title: "Override device IDs",
  },
];

const isHidden = (item: any) =>
  item.hidden === true || /hidden/.test(item.xtype ?? "");
/** Only there to push the next field down a row. */
const isSpacer = (item: any) =>
  /^(displayfield|box)$/.test(item.xtype ?? "") &&
  ![
    "name",
    "itemId",
    "reference",
    "bind",
    "fieldLabel",
    "value",
    "html",
    "autoEl",
  ].some((key) => item[key]);
/** A short text above some fields. The grid mixes them up, so it would point at the wrong one. */
const isHeading = (item: any) =>
  item.xtype === "displayfield" &&
  !item.name &&
  !item.fieldLabel &&
  !item.bind &&
  typeof item.value === "string" &&
  item.value.length < 24;
/** Radio buttons and tables only make sense in the column Proxmox put them in. */
const needsColumns = (items: any[]): boolean =>
  items.some(
    (item) =>
      /radio|grid$/i.test(item.xtype ?? "") ||
      !!item.isXType?.("tablepanel") ||
      (Array.isArray(item.items) && needsColumns(item.items))
  );

const grid = (cls: string, items: any[], more = {}) => ({
  cls: `pt-form-grid ${cls}`,
  defaultType: "panel",
  items,
  layout: "auto",
  xtype: "container",
  ...more,
});

/** An odd field out gets the whole row, and three in a wide group share one. */
function spreadCells(container: any) {
  const inner = container.el.dom.querySelector(".x-autocontainer-innerCt");
  const cells = [...inner.children]
    .flatMap((cell) =>
      cell.classList.contains("pt-stack")
        ? [...cell.querySelectorAll(":scope > .x-form-item")]
        : [cell]
    )
    .filter((cell) => cell.checkVisibility());
  const three =
    cells.length === 3 &&
    container.getWidth() > 600 &&
    !!container.up("[cls~=pt-group]");
  let changed = inner.classList.contains("pt-three") !== three;
  // Through Ext: it writes its own class list back on focus, without a class it was not told about.
  Ext.get(inner).toggleCls("pt-three", three);
  Ext.get(inner).toggleCls("pt-none", !cells.length);
  cells.forEach((cell, i) => {
    const wide = !three && i === cells.length - 1 && i % 2 === 0;
    if (cell.classList.contains("pt-wide") !== wide) {
      Ext.get(cell).toggleCls("pt-wide", wide);
      changed = true;
    }
  });
  if (changed) {
    setTimeout(() => !container.destroyed && container.updateLayout(), 0);
  }
}

/** Takes turns between the two columns. A hidden field stays behind the one it follows. */
function interleave(columns: any[][]) {
  const runs = columns.map((column) => {
    const out: any[][] = [];
    for (const item of column) {
      if (isHidden(item) && out.length) {
        out.at(-1)?.push(item);
      } else {
        out.push([item]);
      }
    }
    return out;
  });
  const longest = Math.max(...runs.map((run) => run.length));
  return Array.from({ length: longest }, (_, i) =>
    runs.flatMap((run) => run[i] ?? [])
  ).flat();
}

export function formRows(left: any, right: any) {
  const columns = [left, right].map((column) =>
    listOf(column).filter((item) => !isSpacer(item))
  );
  for (const item of columns.flat()) {
    if (item.xtype === "displayfield" && typeof item.value === "string") {
      item.value = item.value.replace(/:$/, "");
    }
  }
  if (columns.some(needsColumns)) {
    const filled = columns.filter((column) => column.length);
    return [
      grid(
        "pt-sides",
        filled.map((column) => grid("pt-stacked", column))
      ),
    ];
  }
  const fields = interleave(
    columns.map((column) => column.filter((item) => !isHeading(item)))
  );
  return [
    grid(
      "",
      fields.filter((item) => !isCheckbox(item)),
      { listeners: { afterlayout: spreadCells } }
    ),
    grid("checks", fields.filter(isCheckbox)),
  ].filter((row) => row.items.length);
}

/** Hides the heading while every field under it is hidden. */
function hideEmptyGroup(container: any) {
  const [title, ...rest] = container.items.items;
  const empty = !rest.some(
    (item: any) =>
      item.isVisible() &&
      (!item.items ||
        item.query("component").some((c: any) => c.isVisible(true)))
  );
  if (title.el.isVisible() === empty) {
    title.el.setDisplayed(!empty);
    requestAnimationFrame(
      () => !container.destroyed && container.updateLayout()
    );
  }
}

const group = (title: string, items: any[]) => ({
  cls: "pt-group",
  defaultType: "container",
  items: [{ cls: "pt-group-title", html: title, xtype: "box" }, ...items],
  layout: "anchor",
  listeners: { afterlayout: hideEmptyGroup },
  xtype: "container",
});

/** Takes the fields of each known group out of the columns. */
function splitGroups(panel: any, left: any, right: any, always: boolean) {
  const columns = [listOf(left), listOf(right)];
  const names = new Set(columns.flat().map((item) => item.name));
  const present = GROUPS.filter(
    (known) =>
      (!known.only || known.only.test(panel.$className)) &&
      known.names.filter((name) => names.has(name)).length > 1
  );
  const owner = new Map<any, { at: number; group: (typeof GROUPS)[number] }>();
  for (const column of columns) {
    // A button or a hidden field without a name goes with the field above it.
    let last;
    for (const item of column) {
      if (item.name || !/button|hidden/.test(item.xtype ?? "")) {
        const found = present.find((known) => known.names.includes(item.name));
        last = found && { at: found.names.indexOf(item.name), group: found };
      }
      if (last) {
        owner.set(item, last);
      }
    }
  }
  const groups = present.map((known) => {
    const fields = columns
      .flat()
      .filter((item) => owner.get(item)?.group === known)
      .toSorted((a, b) => (owner.get(a)?.at ?? 0) - (owner.get(b)?.at ?? 0));
    const rows = formRows(fields, []);
    return group(
      english() ? known.title : "",
      isCheckbox(fields[0]) ? rows.toReversed() : rows
    );
  });
  const rest = columns.map((column) =>
    column.filter((item) => !owner.has(item))
  );
  return always || groups.length > 1 || rest.flat().length
    ? { groups, rest }
    : { groups: [], rest: columns };
}

const TEXT_FIELD = /^(textarea|textareafield|textfield|proxmoxtextfield|box)$/;

function arrangeMain(panel: any) {
  const { groups, rest } = splitGroups(
    panel,
    panel.column1,
    panel.column2,
    !!panel.columnT
  );
  const rows = formRows(rest[0], rest[1]);
  const checks = rows.filter((row) => /checks/.test(row.cls));
  const fields = rows.filter((row) => !checks.includes(row));
  const below = listOf(panel.columnB);
  const other = below.findIndex((item) => !TEXT_FIELD.test(item.xtype ?? ""));
  const cut = other === -1 ? below.length : other;
  panel.items = [
    ...listOf(panel.columnT),
    ...fields,
    ...below.slice(0, cut),
    ...checks,
    ...below.slice(cut),
    ...groups,
  ];
}

function arrangeAdvanced(panel: any) {
  if (panel.advancedItems) {
    panel.advancedItems = [
      group(gettext("Advanced"), listOf(panel.advancedItems)),
    ];
    return;
  }
  const { advancedColumn1, advancedColumn2, advancedColumnB } = panel;
  if (!advancedColumn1 && !advancedColumn2 && !advancedColumnB) {
    return;
  }
  const { groups, rest } = splitGroups(
    panel,
    advancedColumn1,
    advancedColumn2,
    true
  );
  const more = [
    ...(rest.flat().length ? formRows(rest[0], rest[1]) : []),
    ...listOf(advancedColumnB),
  ];
  panel.advancedItems = [
    ...groups,
    ...(more.length ? [group(gettext("Advanced"), more)] : []),
  ];
}

export function arrangeForm(panel: any) {
  if (!panel.items && panel.column1 && !panel.column4) {
    arrangeMain(panel);
  }
  arrangeAdvanced(panel);
}

/** Two plain columns side by side, as in some older dialogs, become one grid. */
export function arrangeSides(form: any) {
  const columns = form.items.items;
  const simple = (column: any) =>
    column.xtype === "container" &&
    column.items?.getCount() &&
    column.items.items.every(
      (item: any) =>
        item.isXType("field") || item.isXType("pveDiskStorageSelector")
    );
  if (columns.length !== 2 || !columns.every(simple)) {
    return;
  }
  const [left, right] = columns.map((column: any) =>
    column.items.getRange().map((field: any) => {
      column.remove(field, false);
      field.anchor = undefined;
      return field;
    })
  );
  const rows = formRows(left, right);
  form.removeAll();
  form.setLayout("auto");
  form.add(rows);
}
