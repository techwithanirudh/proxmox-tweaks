const open = async (free) => {
  const code = await read("script");
  await load([VARIANT === "lite" ? styled(code) : code], { free });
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
  await run(() => CR.settle());
};
