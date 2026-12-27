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
  bad: string;
  errs: string[];
  found: NonNullable<Line["found"]>;
}

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    examples: { default: "1", type: "string" },
    mode: { default: "light", type: "string" },
    only: { default: "", type: "string" },
    state: { default: "", type: "string" },
    variant: { default: "script", type: "string" },
    wide: { default: "1440", type: "string" },
    workers: { default: "6", type: "string" },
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
      VARIANT: values.variant,
      WIDE: Number(values.wide),
      ...constants,
    },
    files: {
      audit: join(here, "audit.js"),
      clip: join(here, "clip.js"),
      script: join(
        here,
        values.variant === "lite"
          ? "../../dist/proxmox-tweaks-lite.user.css"
          : "../../dist/proxmox-tweaks.user.js"
      ),
    },
    save: (file, body) => Bun.write(join(out, file), body),
    title: "Proxmox Tweaks crawl",
  });
const seen = new Set<string>();
const driver = (jobs: Job[]) =>
  browse<PressLine>([join(here, "driver.js")], {
    JOBS: jobs,
    SEEN: [...seen],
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
  // Opening Proxmox takes as long as an ordinary page, so one visit does a few.
  const workers = Number(values.workers);
  await pool(queue, workers, async (first) => {
    const extra = Math.min(3, Math.floor(queue.length / workers));
    const jobs = [first, ...queue.splice(0, extra)];
    for (const job of jobs) {
      busy.add(job);
    }
    const { output, said } = await driver(jobs);
    for (const line of said) {
      if (line.inside) {
        seen.add(line.inside);
      }
      if (!line.more) {
        write(line);
      }
    }
    if (!said.length) {
      console.log(output.slice(-300));
    }
    const rest: Job[] = [];
    let isStuck = false;
    for (const job of jobs) {
      busy.delete(job);
      const isDone = said.some((line) => line.done === job.k);
      let more = said.find((line) => line.more?.k === job.k)?.more;
      if (!(isDone || more)) {
        // The first page without an answer broke the visit, not those after it.
        more = isStuck ? job : { ...job, tries: (job.tries ?? 0) + 1 };
        isStuck = true;
      }
      if (more && (more.tries ?? 0) > 2) {
        write({ gaveUp: true, job: job.k });
        process.exitCode = 1;
      } else if (more) {
        rest.push(more);
      }
      console.log(`${job.k} ${more ? "goes on" : "done"}`);
    }
    queue.unshift(...rest);
    keep();
    console.log(`${queue.length} left`);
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
      const isBad = line.bad || line.errs.length;
      if (isBad) {
        process.exitCode = 1;
      }
      console.log(
        isBad ? "FAIL" : "ok  ",
        line.act,
        line.bad,
        ...line.errs.map((error) => `\n  ${error.slice(0, 400)}`),
        ...line.found.map(
          (f) => `\n  ${f.type} ${f.what} «${f.text}» ${f.note}`
        )
      );
    }
    if (!said.length) {
      console.log(`FAIL ${todo[0]} gave no answer\n${output.slice(-600)}`);
      process.exitCode = 1;
    }
    const done = new Set(said.map((line) => line.act));
    todo = done.size ? todo.filter((title) => !done.has(title)) : todo.slice(1);
  }
};

const commands: Record<string, () => unknown> = {
  act,
  press,
  report: () => report(log, Number(values.examples)),
};
const run = commands[command ?? ""];
if (!run) {
  console.error(`Usage: bun tests/crawl/crawl.ts
  press <run>           open every page and press every button
  act <run> <acts.js>   do real work and check the server's answer
  report <run>          list what a press run found
Options: --variant lite, --mode dark, --only <pattern>, --workers <n>, --state slow|fail, --wide <px>, --examples <n>`);
  process.exit(1);
}
mkdirSync(out, { recursive: true });
await run();
