// A page with the build under test on it, and the checks of audit.js and clip.js ready to run.
const open = async (free) => {
  await load([await read("script")], { free });
  await run(
    ([audit, clip]) => {
      const faults = (0, eval)(audit);
      const clipped = (0, eval)(clip);
      window.AUDIT = () => [
        ...faults(),
        ...clipped(CR.win() ? ".x-window" : "body")
          .filter((x) => !/x-toolbar/.test(x.what))
          .map(({ by, cut, text, what }) => ({
            note: `${cut} by ${by}`,
            text,
            type: "clipped",
            what,
          })),
      ];
    },
    [await read("audit"), await read("clip")]
  );
};
const faults = () => run(() => AUDIT());
const click = async (spot) => {
  await m.mouse.click(spot.x, spot.y);
  await sleep(260);
  await run(() => CR.settle(2500));
};
