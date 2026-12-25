const chunk = RECORD ? null : JSON.parse(await read("tape"));
const start = chunk?.start ?? Date.now();
const net = (await read("net")).replace(/;\s*$/, "");
await load(
  [
    `(${net})(${JSON.stringify({ start, tape: chunk?.tape })})`,
    await read("script"),
  ],
  { free: false }
);
await run((code) => (0, eval)(code)(), await read("snap"));
if (!RECORD)
  // Ext starts every timer that is due when any one of them ends, so the speed of
  // the computer decides which page has polled. The slow ones wait for poll().
  await run(() => {
    const NEVER = 1e12;
    const hold = (task) => {
      if (task.interval >= 1000) task.interval = NEVER;
      return task;
    };
    const { prototype } = Ext.util.TaskRunner;
    const { start } = prototype;
    prototype.start = function (task) {
      return start.call(this, hold(task));
    };
    const runner = Ext.TaskManager;
    runner.tasks.forEach(hold);
    CR.poll = () => {
      for (const task of runner.tasks) task.taskRunTime = -NEVER;
      runner.startTimer(0, Ext.Date.now());
    };
  });

const steady = async () => {
  if (RECORD) return run(() => CR.settle(3000));
  // Nothing asked for, and the page as it was at the last two looks.
  await run(async () => {
    await document.fonts.ready;
    let last = "";
    const until = Date.now() + 5000;
    for (let same = 0; same < 2 && Date.now() < until;) {
      await CR.w(100);
      await CR.calm(until - Date.now());
      const now = document.body.innerHTML;
      same = now === last ? same + 1 : 0;
      last = now;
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
  // Long enough for the pressed button to stop shrinking: its menu hangs from it.
  await m.mouse.click(spot.x, spot.y, { delay: 200 });
  await sleep(120); // a menu notices the mouse 100 ms late
  await m.mouse.move(2, 2);
  await steady();
};
const shut = async () => {
  for (let i = 0; i < 4; i++) {
    if (!(await run(() => CR.wins().length + CR.menus().length))) return;
    await run(() => CR.shut());
  }
};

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
    if (left() < 6000) throw new Error("no time left");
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
  if (RECORD) return;
  // The first poll asks, the second one draws what came back.
  for (let i = 0; i < 2; i++) {
    await steady();
    await run(() => CR.poll());
  }
};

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
    tree: Ext.ComponentQuery.query("pveResourceTree")[0]?.getSelection()[0]?.id,
  }));
  const text = `${error.message} ${JSON.stringify(page)} ${error.stack}`;
  say({ at, error: text.slice(0, 900), job: job.k });
};
const perform = async (job) => {
  const from = job.from ?? 0;
  const dialogByStep = {};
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
      dialogByStep[at] = result?.key ?? null;
    }
    if (!RECORD && at < steps.length) throw new Error("no time left");
  } catch (error) {
    await explain(job, at, error);
    if (RECORD) at += 1;
  }
  return { ...job, dialogByStep, from, steps, to: at };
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
  const [styles, errors] = await run(() => [SNAP.styles(), window.__errs]);
  await save("result", JSON.stringify({ errors, styles, views }));
}
say({
  done,
  seconds: (Date.now() - began) / 1000,
  views: Object.keys(views).length,
});
await closeTab(m);
