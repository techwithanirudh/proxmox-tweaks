import { mkdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

import { pool, runInBrowser } from "../browser/run.ts";

interface Line {
  done: number;
  failed: string[];
  errors: string[];
  probe?: unknown;
}

const BUILDS: Record<string, string> = {
  // LITE_BUILD names another build, to compare two.
  lite: process.env.LITE_BUILD ?? "dist/proxmox-tweaks-lite.user.css",
  script: "dist/proxmox-tweaks.user.js",
};

const { values } = parseArgs({
  options: {
    modes: { default: "light,dark", type: "string" },
    only: { default: "", type: "string" },
    probe: { default: "", type: "string" },
    variants: { default: "stock,lite,script", type: "string" },
    wide: { default: "1440", type: "string" },
    workers: { default: "3", type: "string" },
  },
});
const here = import.meta.dirname;
const out = resolve(process.env.LITE_OUT ?? join(here, "out"));
const only = new RegExp(values.only);
const root = join(here, "../..");

const SHOTS = [
  ...readFileSync(join(here, "shots.js"), "utf-8").matchAll(
    /^ {2}"?([\w-]+)"?: (?:async )?\(/gmu
  ),
].map(([, name = ""]) => name);

// A browser run ends after two minutes, room for about a dozen shots.
const batches = (shots: string[]) =>
  Array.from({ length: Math.ceil(shots.length / 12) }, (_, i) =>
    shots.slice(i * 12, i * 12 + 12)
  );

const jobs = values.variants.split(",").flatMap((variant) =>
  values.modes.split(",").flatMap((mode) =>
    // The sign-in page signs the whole run out, so it runs by itself.
    [["login"], SHOTS.filter((shot) => shot !== "login")]
      .map((shots) => shots.filter((shot) => only.test(shot)))
      .flatMap(batches)
      .map((shots) => ({ mode, shots, variant }))
  )
);

await pool(jobs, Number(values.workers), async ({ mode, shots, variant }) => {
  // Other window widths land in their own folders, such as "lite-light-1024".
  const size = values.wide === "1440" ? "" : `-${values.wide}`;
  const folder = join(out, `${variant}-${mode}${size}`);
  mkdirSync(folder, { recursive: true });
  const build = BUILDS[variant];
  const { output, said } = await runInBrowser<Line>({
    code: [join(here, "shots.js")],
    constants: {
      LIMIT: 110_000,
      MODE: mode,
      PROBE: values.probe,
      SHOTS: shots,
      VARIANT: variant,
      WIDE: Number(values.wide),
    },
    files: build ? { build: resolve(root, build) } : {},
    save: (name, body) => Bun.write(join(folder, name), body),
    title: "Proxmox Tweaks lite screenshots",
  });
  const [result] = said;
  if (result?.probe !== undefined) {
    await Bun.write(
      join(folder, `probe-${shots[0]}.json`),
      JSON.stringify(result.probe, null, 1)
    );
    delete result.probe;
  }
  console.log(
    `${variant}-${mode} ${shots.join(" ")}:`,
    result ? JSON.stringify(result) : output.slice(-600)
  );
});
