// Looks for layout faults on a test server by using it.
//
//   bun tests/crawl/crawl.ts press <run>                 presses everything on every page
//   bun tests/crawl/crawl.ts act <run> <acts.js>         does real work, and checks it with the API
//   bun tests/crawl/crawl.ts report <run>                what a run found
//
// Needs PT_HOST and PT_PW (a file with the root password). `press` holds back every request that would
// change something, so it can press Remove. `act` does not. A stopped run goes on where it was.
// Options: --mode dark, --only <regex>, --workers 4, --state slow|fail, --wide 1920, --examples 4
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

import { pool, runInBrowser } from "../browser/run.ts";
import type { Line } from "./report.ts";
import { report } from "./report.ts";

interface Job {
  k: string;
  rid: string;
  tab: string;
  shell?: boolean;
  // Also press the buttons next to the page's title, which are the same on every tab.
  head?: boolean;
  from?: number;
  item?: number;
  tries?: number;
}
interface PressLine extends Line {
  more?: Job;
  nodes?: { rid: string; tabs: string[] }[];
}
interface ActLine extends Line {
  act?: string;
  back: unknown;
  bad: string;
  errs: string[];
  found: NonNullable<Line["found"]>;
  ms: number;
}

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    examples: { default: "1", type: "string" },
    mode: { default: "light", type: "string" },
    only: { default: "", type: "string" },
    state: { default: "", type: "string" },
    wide: { default: "1440", type: "string" },
    workers: { default: "3", type: "string" },
  },
});
const [command, name = "run", actsFile = ""] = positionals;
const here = import.meta.dirname;
const out = join(here, "out", name);
const log = join(out, "log.jsonl");
const only = new RegExp(values.only);

const browse = <L>(code: string[], constants: Record<string, unknown>) =>
  runInBrowser<L>({
    code: [join(here, "audited.js"), ...code],
    constants: {
      LIMIT: 90_000,
      MODE: values.mode,
      WIDE: Number(values.wide),
      ...constants,
    },
    files: {
      audit: join(here, "audit.js"),
      clip: join(here, "clip.js"),
      script: join(here, "../../dist/proxmox-tweaks.user.js"),
    },
    save: (file, body) => Bun.write(join(out, file), body),
    title: "Proxmox Tweaks crawl",
  });
const driver = (jobs: Job[]) =>
  browse<PressLine>([join(here, "driver.js")], {
    JOBS: jobs,
    STATE: values.state,
  });
const write = (line: object) =>
  appendFileSync(log, `${JSON.stringify(line)}\n`);

const allPages = async (): Promise<Job[]> => {
  const { output, said } = await driver([]);
  const nodes = said.find((line) => line.nodes)?.nodes;
  if (!nodes) {
    throw new Error(output.slice(-600));
  }
  const pages = nodes.flatMap(({ rid, tabs }) =>
    tabs.map((tab, i) => ({
      head: i === 0,
      k: `${rid}--${tab}`.replaceAll(/[^\w.-]+/g, "_"),
      rid,
      tab,
    }))
  );
  return [{ k: "shell", rid: "root", shell: true, tab: "search" }, ...pages];
};

const press = async () => {
  const saved = join(out, "queue.json");
  const queue = (
    existsSync(saved)
      ? (JSON.parse(readFileSync(saved, "utf-8")) as Job[])
      : await allPages()
  ).filter((job) => only.test(job.k));
  const busy = new Set<Job>();
  const keep = () =>
    writeFileSync(saved, JSON.stringify([...busy, ...queue], null, 1));
  console.log(queue.length, "pages to do");
  await pool(queue, Number(values.workers), async (job) => {
    busy.add(job);
    const { output, said } = await driver([job]);
    const isDone = said.some((line) => line.done);
    for (const line of said) {
      if (!line.more) {
        write(line);
      }
    }
    const more =
      said.find((line) => line.more)?.more ??
      (isDone ? null : { ...job, tries: (job.tries ?? 0) + 1 });
    if (!said.length) {
      console.log(output.slice(-300));
    }
    if (more && (more.tries ?? 0) > 2) {
      write({ gaveUp: true, job: job.k });
    } else if (more) {
      queue.unshift(more);
    }
    busy.delete(job);
    keep();
    console.log(`${job.k} ${more ? "goes on" : "done"}, ${queue.length} left`);
  });
};

const act = async () => {
  const acts = resolve(actsFile);
  const names = [
    ...readFileSync(acts, "utf-8").matchAll(/^ {4}"([^"]+)",$/gm),
  ].map(([, title = ""]) => title);
  let todo = names.filter((title) => only.test(title));
  while (todo.length) {
    const { output, said } = await browse<ActLine>(
      [acts, join(here, "act.js")],
      { TODO: todo }
    );
    for (const line of said) {
      write(line);
      const result = line.bad || line.errs.length ? "FAIL" : "ok  ";
      console.log(
        result,
        line.act,
        line.bad,
        JSON.stringify(line.back ?? "").slice(0, 260),
        ...line.errs.map((error) => `\n  ${error.slice(0, 400)}`),
        ...line.found.map(
          (f) => `\n  ${f.type} ${f.what} «${f.text}» ${f.note}`
        )
      );
    }
    if (!said.length) {
      console.log(output.slice(-600));
    }
    const done = new Set(said.map((line) => line.act));
    todo = done.size ? todo.filter((title) => !done.has(title)) : todo.slice(1);
  }
};

mkdirSync(out, { recursive: true });
const commands: Record<string, () => unknown> = {
  act,
  press,
  report: () => report(log, Number(values.examples)),
};
await commands[command ?? ""]?.();
