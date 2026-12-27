const began = Date.now();
const left = () => LIMIT - (Date.now() - began);
const read = async (name) =>
  (await fetch(`${RUNNER}/${encodeURIComponent(name)}`)).text();
const save = (name, body) =>
  fetch(`${RUNNER}/${encodeURIComponent(name)}`, { body, method: "PUT" });
const say = (value) => console.log(`OUT ${JSON.stringify(value)}`);

const m = await openTab(`${BASE}/pve-blank`, { waitUntil: "domcontentloaded" });
await m.setViewportSize({ width: WIDE, height: WIDE > 1440 ? 1080 : 900 });
if (/Privacy error/.test(await m.title())) {
  await m.keyboard.type("thisisunsafe", { delay: 40 });
  await sleep(2500);
}
const run = (fn, arg) => m.evaluate(fn, arg);
const shoot = async (name) =>
  save(
    `${name.replace(/[^\w.-]+/g, "_")}.jpg`,
    await m.screenshot({ type: "jpeg", quality: 70 })
  );

await run(async (password) => {
  const body = new URLSearchParams({ password, username: "root@pam" });
  const answer = await fetch("/api2/json/access/ticket", {
    body,
    method: "POST",
  });
  const { ticket } = (await answer.json()).data;
  document.cookie = `PVEAuthCookie=${encodeURIComponent(ticket)}; path=/; secure; samesite=lax`;
}, PASSWORD);

// The lite style is CSS: Stylus injects what is inside its @-moz-document section.
const styled = (css) =>
  `(() => { const s = document.createElement("style"); s.id = "pt-lite"; s.textContent = ${JSON.stringify(
    css.replace(/^[\s\S]*?@-moz-document[^{]*\{/, "").replace(/\}\s*$/, "")
  )}; document.documentElement.append(s); })()`;
const load = async (scripts, options) => {
  await run(
    ([code, args]) => (0, eval)(code)(args),
    [await read("boot"), ["#v1:0:18:4:::::::", MODE, ...scripts]]
  );
  for (let i = 0; i < 60; i++) {
    await sleep(250);
    const ready = await run(
      () =>
        !!window.Ext?.ComponentQuery?.query("pveResourceTree")[0]
          ?.getStore()
          .getRoot().childNodes.length
    ).catch(() => false);
    if (ready) break;
  }
  await run(
    ([helpers, given]) => (0, eval)(helpers)(given),
    [await read("page"), options]
  );
  const broken = await run(() =>
    document.querySelector("#proxmox-tweaks, #pt-lite")
      ? null
      : `The userscript did not start. ${window.__errs.join(" ")}`
  );
  if (broken) throw new Error(broken);
  await sleep(1200);
};
