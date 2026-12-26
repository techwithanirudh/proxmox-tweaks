let shots = 0;
let home = "";
const visit = async (job) => {
  await run((shell) => (CR.shell = shell), !!job.shell);
  await run(([rid, tab]) => CR.go(rid, tab), [job.rid, job.tab]);
  home = await run(() => location.hash);
};
const tidy = async () => {
  for (let i = 0; i < 4; i++) {
    if (!(await run(() => CR.wins().length + CR.menus().length))) return;
    await run(() => CR.shut());
  }
};

const seen = new Set(SEEN);
const inspect = async (job, at, key, shot) => {
  const inside = await run(() => CR.dialog(AUDIT, true)).catch((error) => ({
    err: String(error).slice(0, 300),
    notes: [],
  }));
  if (!inside) return;
  const { err, notes, skipped } = inside;
  say({ at, err, inside: key, job: job.k, notes, skipped });
  if (notes.length) await shoot(`${shot}-in`);
};
const submit = async (job, at, shot) => {
  const button = await run(() => CR.submit(true));
  if (!button) return;
  const before = await run(() => CR.wins().length);
  await click(button);
  const after = await run(() => ({
    blocked: CR.blocked.splice(0),
    dialog: String(CR.win()?.title),
    found: AUDIT(),
    windows: CR.wins().length,
  }));
  say({ at: `${at} > submit`, job: job.k, ...after });
  if (after.windows > before || after.found.length) await shoot(`${shot}-sent`);
};
const dialog = async (job, at) => {
  const { isMessage, key } = await run(() => {
    const win = CR.win();
    return {
      isMessage: win === Ext.Msg,
      key: `${win.xtype || ""}|${win.title}`.replace(/<[^>]+>|\d+/g, ""),
    };
  });
  const found = await faults();
  const shot = `${job.k}--${shots++}`;
  await shoot(shot);
  say({ at, dialog: key, found, job: job.k, shot });
  if (!(isMessage || seen.has(key))) await inspect(job, at, key, shot);
  seen.add(key);
  // These two load the page again.
  if (!/Color theme|Language/.test(key)) await submit(job, at, shot);
  const button = await run(() => CR.close());
  if (button?.x) await click(button);
  await tidy();
};

const outcome = async (job, at) => {
  const { hash, menus, windows, ...said } = await run(() => ({
    blocked: CR.blocked.splice(0),
    errs: window.__errs.splice(0),
    hash: location.hash,
    menus: CR.menus().length,
    opened: CR.opened.splice(0),
    windows: CR.wins().length,
  }));
  if (Object.values(said).some((list) => list.length))
    say({ at, job: job.k, ...said });
  if (windows) await dialog(job, at);
  else if (!menus) {
    const found = await faults();
    if (found.length) say({ at, found, job: job.k, page: true });
  }
  if (hash !== home) {
    await visit(job);
    return "moved";
  }
  return menus && !windows ? "menu" : "done";
};

const rowButtons = async (grid, { n, prop }, known) => {
  await run(() => CR.unpick());
  const buttons = [];
  const rows = prop
    ? Array.from({ length: Math.min(n, 30) }, (_, i) => i)
    : [...new Set([0, n - 1])].filter((i) => i >= 0);
  const added = new Set();
  for (const row of rows) {
    const name = await run(([g, r]) => CR.pick(g, r), [grid, row]);
    if (name === null) continue;
    for (const button of await run(() => CR.list())) {
      const key = button.t + button.n;
      const isOwn = prop && /edit/i.test(button.t);
      if (button.dis || button.head) continue;
      if (!isOwn && (known.has(key) || added.has(key))) continue;
      added.add(key);
      buttons.push({
        ...button,
        label: `${button.t} @${name}`,
        row: [grid, row],
      });
    }
  }
  return buttons;
};
const targets = async (job) => {
  await run(() => CR.unpick());
  await sleep(150);
  const buttons = (await run(() => CR.list()))
    .filter((button) => !button.dis && (job.head || !button.head))
    .map((button) => ({ ...button, label: button.t }));
  const known = new Set(buttons.map((button) => button.t + button.n));
  const grids = await run(() => CR.rows());
  const ofRows = [];
  for (let i = 0; i < grids.length; i++)
    ofRows.push(...(await rowButtons(i, grids[i], known)));
  const spots = await run(() => CR.spots());
  // The page's own buttons go last: a filter can empty the list.
  return [
    ...ofRows,
    // Last list first: a click in one list can empty the next.
    ...spots.toReversed().map((spot) => ({ label: spot.t, spot })),
    ...buttons,
  ];
};

const press = async ({ n, row, spot, t }) => {
  if (spot) {
    const at = await run((s) => CR.spot(s), spot);
    if (!at) return false;
    await m.mouse.click(at.x, at.y, { button: "right" });
    await sleep(350);
    return true;
  }
  if (row) await run(([grid, i]) => CR.pick(grid, i), row);
  else await run(() => CR.unpick());
  // Closing a window reloads the list under it.
  let at = null;
  for (let i = 0; i < 6 && !at; i++) {
    if (i) await sleep(200);
    at = await run(([text, nth]) => CR.find(text, nth), [t, n]);
  }
  if (!at || at.dis) return false;
  await click(at);
  return true;
};
// These end the session, or change the sidebar for every run after this one.
const SKIP = /^Log ?out$|^(Server|Folder|Pool|Tag) view$/i;
const pressMenu = async (job, target, first) => {
  const menu = await run(() => CR.items());
  const shot = `${job.k}--menu${shots++}`;
  await shoot(shot);
  say({ at: target.label, found: await faults(), job: job.k, menu, shot });
  for (let i = first; i < menu.length; i++) {
    const { dis, t } = menu[i];
    if (dis || SKIP.test(t)) continue;
    if (left() < 16_000) return i;
    const at = `${target.label} > ${t}`;
    await tidy();
    await press(target);
    const entry = await run((text) => CR.item(text), t);
    if (!entry) {
      say({ at, gone: true, job: job.k });
      continue;
    }
    await click(entry);
    await outcome(job, at);
  }
  await tidy();
  return null;
};
// Proxmox can lose a layout for good, and everything after it looks broken too.
const isBroken = () => run(() => Ext.Component.layoutSuspendCount > 0);
const pressAll = async (job) => {
  await visit(job);
  if (!job.from) {
    await shoot(job.k);
    say({ at: "page", found: await faults(), job: job.k, page: true });
  }
  const list = await targets(job);
  if (!job.from) say({ buttons: list.map((t) => t.label), job: job.k });
  await run(() => CR.unpick());
  for (let from = job.from ?? 0; from < list.length; from++) {
    const target = list[from];
    if (left() < 16_000) return { ...job, from, item: 0 };
    await tidy();
    if (!(await press(target))) {
      say({ at: target.label, gone: true, job: job.k });
      continue;
    }
    const result = await outcome(job, target.label);
    if (await isBroken()) {
      say({ at: target.label, found: await faults(), job: job.k });
      return { ...job, from: from + 1, item: 0 };
    }
    if (result !== "menu") continue;
    const first = from === job.from ? (job.item ?? 0) : 0;
    const item = await pressMenu(job, target, first);
    if (item !== null) return { ...job, from, item };
  }
  await tidy();
  return null;
};

const look = async (job, shot) => {
  const found = await faults();
  await shoot(shot);
  say({ at: "page", found, job: job.k, page: true, shot });
};
const showState = async (job) => {
  const net = STATE === "slow" ? { delay: 3500 } : { fail: true };
  await run((change) => Object.assign(CR.net, change), net);
  await run(([rid, tab]) => CR.go(rid, tab, true), [job.rid, job.tab]);
  if (STATE === "slow") {
    await sleep(120);
    await shoot(`${job.k}-120`);
    await sleep(900);
    await look(job, `${job.k}-900`);
  } else {
    await run(() => CR.settle(3000));
    await look(job, job.k);
  }
  await run(() => Object.assign(CR.net, { delay: 0, fail: false }));
  await tidy();
  await run(() => CR.settle(9000));
  const isWaiting = await run(() =>
    [...document.querySelectorAll(".pt-skeleton")].some((e) =>
      e.checkVisibility()
    )
  );
  if (isWaiting) {
    await shoot(`${job.k}-waiting`);
    say({ at: "page", err: "placeholder rows never left", job: job.k });
  }
  return null;
};

const discover = async () => {
  const nodes = [];
  const kinds = new Set();
  for (const [rid, type, status] of await run(() => CR.tree())) {
    try {
      await run((id) => CR.go(id), rid);
      await sleep(1100);
      const tabs = await run(() => CR.tabs());
      const kind = [type, status, ...tabs].join();
      if (kinds.has(kind)) continue;
      kinds.add(kind);
      nodes.push({ rid, tabs });
    } catch (error) {
      say({ err: String(error).slice(0, 200), job: rid });
    }
  }
  say({ nodes });
};

await open(false);
if (!JOBS.length) await discover();
let isOver = false;
for (const job of JOBS) {
  if (isOver || left() < 22_000) {
    say({ more: job });
    continue;
  }
  try {
    const more = await (STATE ? showState(job) : pressAll(job));
    say(more ? { more } : { done: job.k });
    isOver = await isBroken();
  } catch (error) {
    const crash = `${error.name}: ${error.message} ${error.stack ?? ""}`;
    say({ crash: crash.slice(0, 500), job: job.k });
    say({ more: { ...job, tries: (job.tries ?? 0) + 1 } });
    isOver = true;
  }
}
await closeTab(m);
