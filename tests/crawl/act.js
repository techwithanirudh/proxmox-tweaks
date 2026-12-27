const until = async (find, arg, tries, missing) => {
  for (let i = 0; i < tries; i++) {
    const at = await run(find, arg);
    if (at) return at;
    await sleep(280);
  }
  throw new Error(await missing());
};
const t = {
  api: (url) =>
    run(
      (path) =>
        new Promise((resolve) => {
          Proxmox.Utils.API2Request({
            failure: ({ htmlStatus }) => resolve({ error: htmlStatus }),
            success: ({ result }) => resolve(result.data),
            url: path,
          });
        }),
      url
    ),
  fill: async (values) => {
    const missing = await run(async (wanted) => {
      const win = CR.win();
      if (!win) return ["a window"];
      const none = [];
      for (const [key, value] of Object.entries(wanted)) {
        const fields = win
          .query("field")
          .filter((f) =>
            [f.name, f.itemId, f.reference, f.fieldLabel, f.boxLabel].includes(
              key
            )
          );
        const field =
          fields.find((f) => f.isVisible(true) && !f.isDisabled()) ?? fields[0];
        field?.setValue(value);
        if (!field) none.push(key);
        await CR.w(220);
      }
      return none;
    }, values);
    if (!missing.length) return;
    const there = await run(() =>
      CR.win()
        ?.query("field")
        .filter((f) => f.isVisible(true))
        .map((f) => f.name || f.fieldLabel || f.boxLabel)
    );
    throw new Error(`no ${missing} among ${JSON.stringify(there)}`);
  },
  go: async (rid, tab) => {
    await run(() => CR.shut());
    await run(([r, k]) => CR.go(r, k), [rid, tab]);
    await sleep(300);
  },
  item: async (text) => {
    const at = await run((x) => CR.item(x), text);
    if (!at) {
      const items = JSON.stringify(await run(() => CR.items()));
      throw new Error(`no menu item "${text}": ${items}`);
    }
    await m.mouse.click(at.x, at.y);
    await sleep(600);
  },
  press: async (text, n = 0) => {
    const at = await until(
      ([label, i]) => {
        const button = CR.controls(CR.win()?.el.dom).filter(
          (c) => c.t === label
        )[i];
        if (!button || button.dis) return null;
        button.e.scrollIntoView({ block: "nearest" });
        const box = button.e.getBoundingClientRect();
        return {
          x: box.left + Math.min(box.width / 2, 60),
          y: box.top + box.height / 2,
        };
      },
      [text, n],
      20,
      async () => {
        const buttons = await run(() =>
          CR.controls(CR.win()?.el.dom).map(
            (c) => c.t + (c.dis ? " (off)" : "")
          )
        );
        return `no button "${text}" among ${JSON.stringify(buttons)}`;
      }
    );
    await m.mouse.click(at.x, at.y);
    await sleep(350);
  },
  row: async (text) => {
    const at = await until(
      (wanted) => {
        const win = CR.win();
        const grids = win
          ? win.query("tablepanel").filter((g) => g.isVisible(true))
          : CR.grids();
        const plain = (_, value) =>
          value instanceof Object && value.isComponent ? 0 : value;
        for (const grid of grids) {
          const record = grid
            .getStore()
            .getRange()
            .find((r) => JSON.stringify(r.data, plain).includes(wanted));
          const row = record && grid.getView().getNode(record);
          if (!row) continue;
          row.scrollIntoView({ block: "nearest" });
          const box = row.getBoundingClientRect();
          return {
            x: box.left + Math.min(220, box.width / 3),
            y: box.top + Math.min(18, box.height / 2),
          };
        }
        return null;
      },
      text,
      16,
      () => `no row with "${text}"`
    );
    await m.mouse.click(at.x, at.y);
    await sleep(350);
  },
  shut: () => run(() => CR.shut()),
  sleep,
  submit: async () => {
    const at = await run(() => CR.submit());
    if (!at) {
      const wrong = await run(() =>
        CR.win()
          ?.query("field")
          .filter((f) => f.isVisible(true) && f.isValid && !f.isValid())
          .map((f) => [f.name || f.fieldLabel, f.getErrors?.()])
      );
      throw new Error(`submit is off: ${JSON.stringify(wrong)}`);
    }
    const before = await run(() => CR.win().id);
    await m.mouse.click(at.x, at.y);
    for (let i = 0; i < 60; i++) {
      await sleep(250);
      const { error, id } = await run(() => {
        const win = CR.win();
        const failed = win === Ext.Msg && /error/i.test(win.title);
        return {
          error: failed && win.el.dom.innerText.slice(0, 300),
          id: win?.id,
        };
      });
      if (error) throw new Error(`the server said: ${error}`);
      if (id !== before) {
        await sleep(400);
        return;
      }
    }
    throw new Error("the window is still open");
  },
  tab: async (text) => {
    const at = await run((label) => {
      const tabs = CR.win()?.query("tab") ?? [];
      const box = tabs
        .find((tab) => tab.el.dom.innerText.trim() === label)
        ?.el.dom.getBoundingClientRect();
      return (
        box && { x: box.left + box.width / 2, y: box.top + box.height / 2 }
      );
    }, text);
    if (!at) throw new Error(`no tab "${text}"`);
    await m.mouse.click(at.x, at.y);
    await sleep(600);
  },
  title: () => run(() => String(CR.win()?.title)),
  want: (isTrue, what) => {
    if (!isTrue) throw new Error(`not so: ${what}`);
  },
  yes: () => t.submit(),
};

await open(true);
for (const [name, act] of ACTS) {
  if (!TODO.includes(name)) continue;
  if (left() < 25_000) break;
  let bad = "";
  await run(() => (window.__errs = []));
  try {
    await act(t);
  } catch (error) {
    bad = String(error.message).slice(0, 700);
  }
  const errs = await run(() => window.__errs.splice(0)).catch(() => []);
  const found = await faults().catch(() => []);
  if (bad || errs.length) await shoot(name);
  say({ act: name, bad, errs, found });
}
await closeTab(m);
