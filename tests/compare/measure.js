// Works through JOBS until the time is up. Each job is a page plus the dialogs, menus and pickers its
// buttons open. "record" saves the server's answers and the steps, "snap" replays both and saves what
// every step looks like.
const chunk = RECORD ? null : JSON.parse(await read("tape"));
const start = chunk?.start ?? Date.now();
const net = (await read("net"))
  .replace(/;\s*$/, "")
  .replace(/^(\/\/.*\n)+/, "(");
await load(
  [
    `${net})(${JSON.stringify({ start, tape: chunk?.tape })})`,
    await read("script"),
  ],
  { free: false }
);
await run((code) => (0, eval)(code)(), await read("snap"));

const steady = async () => {
  await run(() => CR.settle(3000));
  if (RECORD) return;
  await run(async () => {
    await document.fonts.ready;
    let last = "";
    for (let i = 0; i < 12; i++) {
      SNAP.still();
      const now = `${document.body.querySelectorAll("*").length} ${document.body.innerText.length} ${[...document.querySelectorAll(".x-window, .x-panel, .pt-menu")].map((e) => `${e.offsetLeft},${e.offsetTop},${e.offsetWidth},${e.offsetHeight}`)}`;
      if (now === last) return;
      last = now;
      await CR.w(160);
    }
  });
};
const views = {};
const look = async (name, states = false) => {
  await steady();
  if (RECORD) return;
  views[name] = await run(() => SNAP.take());
  if (states)
    for (const state of ["hover", "focus"])
      views[`${name} (${state})`] = await run((s) => SNAP.forced(s), state);
  if (SHOTS) await shoot(name);
};
const click = async (spot) => {
  await m.mouse.click(spot.x, spot.y);
  await m.mouse.move(2, 2);
  await steady();
};
const shut = async () => {
  for (let i = 0; i < 4; i++) {
    if (!(await run(() => CR.wins().length + CR.menus().length))) return;
    await run(() => CR.shut());
  }
};

// The tabs, the advanced settings and the pickers of the dialog on top.
const partsOf = () =>
  run(() => {
    const win = CR.win();
    if (win === Ext.Msg) return [];
    const tabs = win.query("tabpanel").flatMap((panel, p) =>
      panel.items.items
        .map((tab, i) => ({ tab, part: ["tab", p, i] }))
        .filter(
          ({ tab }) => panel.isVisible(true) && tab !== panel.getActiveTab()
        )
        .map(({ part }) => part)
    );
    const pickers = win.query("pickerfield").map((_, i) => ["pick", i]);
    return [...tabs, ["advanced"], ...pickers.slice(0, 12)];
  });
const showPart = (part) =>
  run(async ([kind, a, b]) => {
    const win = CR.win();
    if (!win) return false;
    if (kind === "tab") {
      const panel = win.query("tabpanel")[a];
      const tab = panel?.items.items[b];
      if (!tab || tab.tab?.hidden) return false;
      tab.enable();
      panel.setActiveTab(tab);
      return true;
    }
    if (kind === "advanced") {
      const box = win
        .query("checkbox")
        .find(
          (c) => c.hasCls("pt-dlg-adv") || /advanced/i.test(c.boxLabel || "")
        );
      if (!box?.isVisible(true)) return false;
      box.setValue(true);
      return true;
    }
    const field = win.query("pickerfield")[a];
    if (!field?.isVisible(true) || field.isDisabled() || field.readOnly)
      return false;
    field.expand();
    await CR.w(120);
    return true;
  }, part).catch(() => false);
const dialog = async (name) => {
  await look(name, true);
  for (const part of await partsOf()) {
    if (left() < 6000) break;
    if (!(await showPart(part))) continue;
    await look(`${name} / ${part.join(" ")}`);
    if (part[0] === "pick")
      await run(
        (i) => CR.win()?.query("pickerfield")[i]?.collapse?.(),
        part[1]
      );
  }
};

const press = async (job, step) => {
  const name = `${job.k} > ${step.join(" > ")}`;
  await shut();
  const [at, button, n, item] = step;
  if (at === "") await run(() => CR.unpick());
  else await run(([grid, row]) => CR.pick(+grid, +row), at.split("."));
  const spot = await run(([t, i]) => CR.find(t, i), [button, +n]);
  if (!spot || spot.dis) return null;
  const hash = await run(() => location.hash);
  await click(spot);
  if (item !== undefined) {
    const entry = await run((t) => CR.item(t), item);
    if (!entry) return null;
    await click(entry);
  }
  const now = await run(() => ({
    key: CR.win() ? `${CR.win().xtype}|${CR.win().title}` : null,
    items:
      CR.menus().length && !CR.wins().length
        ? CR.items()
            .filter((i) => !i.dis)
            .map((i) => i.t)
        : [],
    hash: location.hash,
  }));
  if (now.key) await dialog(name);
  else await look(name);
  await shut();
  if (now.hash !== hash) await open(job);
  return now;
};
const open = async (job) => {
  await run((s) => (CR.shell = s), !!job.shell);
  await run(([r, t]) => CR.go(r, t), [job.rid, job.tab]);
};

// What there is to press on a page. In a list of settings every row has its own dialog.
const findSteps = async () => {
  const buttons = (await run(() => CR.list())).filter((button) => !button.dis);
  const steps = buttons.map((button) => ["", button.t, button.n]);
  const known = new Set(buttons.map((button) => button.t + button.n));
  const grids = await run(() => CR.rows());
  for (const [grid, { n, prop }] of grids.entries()) {
    for (let row = 0; row < Math.min(n, prop ? 40 : 1); row++) {
      await run(([i, j]) => CR.pick(i, j), [grid, row]);
      for (const button of await run(() => CR.list())) {
        const key = button.t + button.n;
        const isOwn = prop && /edit/i.test(button.t);
        if (button.dis || (known.has(key) && !isOwn)) continue;
        known.add(key);
        steps.push([`${grid}.${row}`, button.t, button.n]);
      }
    }
  }
  return steps;
};
const explain = async (job, at, error) => {
  await shoot(`failed-${at}`);
  const page = await run(() => ({
    content: Ext.ComponentQuery.query("#content")[0]?.items?.items.map(
      (c) => c.xtype
    ),
    errors: window.__errs,
    missed: window.__missed,
    tree: Ext.ComponentQuery.query("pveResourceTree")[0]?.getSelection()[0]?.id,
  }));
  const text = `${error.message} ${JSON.stringify(page)} ${error.stack}`;
  say({ at, error: text.slice(0, 900), job: job.k });
};
// Returns the job with the steps it did and where it stopped.
const perform = async (job) => {
  const from = job.from ?? 0;
  const keys = {};
  let steps = [...(job.steps ?? [])];
  let at = from;
  try {
    await open(job);
    if (!job.resumed) await look(job.k, true);
    if (!job.steps) steps = await findSteps();
    for (; at < steps.length && left() > 12_000; at++) {
      const result = await press(job, steps[at]);
      if (RECORD && steps[at].length === 3 && result?.items.length)
        steps.splice(at + 1, 0, ...result.items.map((t) => [...steps[at], t]));
      keys[at] = result?.key ?? null;
    }
  } catch (error) {
    await explain(job, at, error);
    if (RECORD) at += 1;
  }
  return { ...job, from, keys, steps, to: at };
};

const done = [];
for (const job of JOBS) {
  if (left() < 9000) break;
  const result = await perform(job);
  done.push(result);
  if (result.to < result.steps.length) break;
}
if (RECORD) {
  const tape = await run(() => window.__tape);
  await save("result", JSON.stringify({ start, jobs: done, tape }));
} else {
  const [styles, missed, errors] = await run(() => [
    SNAP.styles(),
    window.__missed,
    window.__errs,
  ]);
  await save("result", JSON.stringify({ errors, missed, styles, views }));
}
say({
  done,
  seconds: (Date.now() - began) / 1000,
  views: Object.keys(views).length,
});
await closeTab(m);
