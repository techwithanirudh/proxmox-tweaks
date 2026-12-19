// Presses everything on the pages in JOBS, one thing at a time, and says what looks wrong.
// Without JOBS it lists the pages this server has.
let shots = 0;
// Where a page is, to notice a button that leads somewhere else.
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

const seen = new Set();
// Opens every list and flips every switch in a dialog, the first time it shows up.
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
  const button = await run(() => CR.submit());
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
      key: `${win.xtype || ""}|${win.title}`,
    };
  });
  const found = await faults();
  const shot = `${job.k}--${shots++}`;
  await shoot(shot);
  say({ at, dialog: key, found, job: job.k, shot });
  if (isMessage || !seen.has(key)) await inspect(job, at, key, shot);
  seen.add(key);
  // These two load the page again.
  if (!/Color theme|Language/.test(key)) await submit(job, at, shot);
  const button = await run(() => CR.close());
  if (button?.x) await click(button);
  await tidy();
};

// Says what a press led to, and goes back to the page if it left it.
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
    say({ at, job: job.k, moved: hash });
    await visit(job);
    return "moved";
  }
  return menus && !windows ? "menu" : "done";
};

// The buttons a row adds when it is selected. In a list of settings every row has its own dialog.
const rowButtons = async (grid, { n, prop }, known) => {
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
  for (let i = 0; i < grids.length; i++)
    buttons.push(...(await rowButtons(i, grids[i], known)));
  const spots = await run(() => CR.spots());
  return [...buttons, ...spots.map((spot) => ({ label: spot.t, spot }))];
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
  const at = await run(([text, i]) => CR.find(text, i), [t, n]);
  if (!at || at.dis) return false;
  await click(at);
  return true;
};
// Presses the entries of an open menu. Returns the entry it stopped at when the time is up.
const pressMenu = async (job, target, first) => {
  const menu = await run(() => CR.items());
  const shot = `${job.k}--menu${shots++}`;
  await shoot(shot);
  say({ at: target.label, found: await faults(), job: job.k, menu, shot });
  for (let i = first; i < menu.length; i++) {
    const { dis, t } = menu[i];
    if (dis || t === "Log out") continue;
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
    if ((await outcome(job, target.label)) !== "menu") continue;
    const first = from === job.from ? (job.item ?? 0) : 0;
    const item = await pressMenu(job, target, first);
    if (item !== null) return { ...job, from, item };
  }
  await tidy();
  return null;
};

// A page while the server is slow, or when it answers with an error.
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
  for (const [rid] of await run(() => CR.tree())) {
    try {
      await run((id) => CR.go(id), rid);
      await sleep(1100);
      nodes.push({ rid, tabs: await run(() => CR.tabs()) });
    } catch (error) {
      say({ err: String(error).slice(0, 200), job: rid });
    }
  }
  say({ nodes });
};

await open(false);
if (!JOBS.length) await discover();
for (const job of JOBS) {
  if (left() < 22_000) {
    say({ more: job });
    continue;
  }
  try {
    const more = await (STATE ? showState(job) : pressAll(job));
    say(more ? { more } : { done: job.k });
  } catch (error) {
    const crash = `${error.name}: ${error.message} ${error.stack ?? ""}`;
    say({ crash: crash.slice(0, 500), job: job.k });
    say({ more: { ...job, tries: (job.tries ?? 0) + 1 } });
    await open(false).catch(() => {});
  }
}
await closeTab(m);
