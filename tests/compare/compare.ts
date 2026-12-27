import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

import { pool, runInBrowser } from "../browser/run.ts";
import { diff } from "./diff.ts";

interface Job {
  k: string;
  rid: string;
  tab: string;
  shell?: boolean;
  steps?: (string | number)[][];
  dialogByStep?: Record<string, string | null>;
  from?: number;
  to?: number;
  resumed?: boolean;
}
interface Line {
  done?: Job[];
  seconds: number;
  views: number;
  job?: string;
  at?: number;
  error?: string;
}

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    ignore: { default: "(?!)", type: "string" },
    mode: { default: "light", type: "string" },
    only: { default: "", type: "string" },
    resume: { default: false, type: "boolean" },
    shots: { default: false, type: "boolean" },
    workers: { type: "string" },
  },
});
const [command, ...args] = positionals;
const here = import.meta.dirname;
const out = resolve(process.env.PT_OUT ?? join(here, "out"));
const only = new RegExp(values.only);
// Only a recording waits for the test server.
const workers = Number(values.workers ?? (command === "record" ? 4 : 8));
const tapes = join(out, "tapes");
const tapeOf = (chunk: string) => join(tapes, `${chunk}.json`);
const snaps = (name: string) => join(out, "snaps", `${name}-${values.mode}`);
const readJson = <T>(path: string): T =>
  JSON.parse(readFileSync(path, "utf-8"));

const drive = async (
  chunk: string,
  script: string,
  result: string,
  jobs: Job[]
) => {
  const isReplay = result !== tapeOf(chunk);
  const { output, said } = await runInBrowser<Line>({
    code: [join(here, "measure.js")],
    constants: {
      JOBS: jobs,
      // A replay measures more than a recording does, so it gets more time.
      LIMIT: isReplay ? 95_000 : 60_000,
      MODE: values.mode,
      RECORD: !isReplay,
      SHOTS: values.shots,
      WIDE: 1440,
    },
    files: {
      net: join(here, "net.js"),
      script: resolve(script),
      snap: join(here, "snap.js"),
      tape: tapeOf(chunk),
    },
    save: (name, body) =>
      Bun.write(
        name === "result" ? result : result.replace(/json$/, name),
        body
      ),
    title: "Proxmox Tweaks comparison",
  });
  for (const { at, error, job } of said) {
    if (error) {
      console.log(chunk, `${job} step ${at}: ${error}`);
      process.exitCode = 1;
    }
  }
  const done = said.find((line) => line.done);
  if (!done) {
    console.log(chunk, output.slice(-600));
  }
  return done;
};

const driveAll = async <T>(
  queue: T[],
  nameOf: (item: T) => string,
  work: (item: T, chunk: string) => Promise<string | undefined>
) => {
  const tries = new Map<string, number>();
  await pool(queue, workers, async (item) => {
    const chunk = nameOf(item);
    const said = await work(item, chunk);
    const failed = tries.get(chunk) ?? 0;
    if (!said && failed < 2) {
      tries.set(chunk, failed + 1);
      queue.push(item);
    } else if (!said) {
      process.exitCode = 1;
    }
    console.log(`${chunk} ${said ?? "failed"}, ${queue.length} left`);
  });
};

const chunks = () =>
  readdirSync(tapes)
    .filter((file) => file.endsWith(".json"))
    .map((file) => file.slice(0, -".json".length))
    .filter((name) => only.test(name))
    .toSorted();

const pagesToRecord = () => {
  const pages = readJson<Record<string, string[]>>(join(here, "pages.json"));
  const jobs = Object.entries(pages).flatMap(([rid, tabs]) =>
    tabs.map((tab): Job => ({
      k: `${rid}--${tab}`.replaceAll(/[^\w.-]+/g, "_"),
      rid,
      tab,
    }))
  );
  return [{ k: "shell", rid: "root", shell: true, tab: "search" }, ...jobs];
};

const dropRepeats = () => {
  const seen = new Set<string>();
  for (const name of chunks()) {
    const chunk = readJson<{ jobs: Job[] }>(tapeOf(name));
    for (const job of chunk.jobs) {
      const { dialogByStep = {}, from = 0, to = 0 } = job;
      job.steps = job.steps?.filter((_, i) => {
        if (i < from || i >= to) {
          return false;
        }
        const key = dialogByStep[i]?.replaceAll(/\d+/g, "#");
        const isRepeat = key !== undefined && seen.has(key);
        if (key) {
          seen.add(key);
        }
        return !isRepeat;
      });
      delete job.from;
      delete job.dialogByStep;
    }
    writeFileSync(tapeOf(name), JSON.stringify(chunk));
  }
};

const record = async (script: string) => {
  mkdirSync(tapes, { recursive: true });
  const isWanted = (job: Job) =>
    only.test(job.k) && !(values.resume && existsSync(tapeOf(`${job.k}@0`)));
  const queue = pagesToRecord().filter(isWanted);
  const nameOf = (job: Job) => `${job.k}@${job.from ?? 0}`;
  await driveAll(queue, nameOf, async (next, chunk) => {
    const result = await drive(chunk, script, tapeOf(chunk), [next]);
    const [job] = result?.done ?? [];
    if (!result || !job) {
      return;
    }
    const steps = job.steps?.length ?? 0;
    if ((job.to ?? 0) < steps) {
      queue.unshift({ ...job, from: job.to, dialogByStep: {}, resumed: true });
    }
    return `steps ${job.from}-${job.to}/${steps} ${result.seconds.toFixed(0)}s`;
  });
  dropRepeats();
};

const snap = async (script: string, name: string) => {
  mkdirSync(snaps(name), { recursive: true });
  const nameOf = (chunk: string) => chunk;
  await driveAll(chunks(), nameOf, async (chunk) => {
    const { jobs } = readJson<{ jobs: Job[] }>(tapeOf(chunk));
    const path = join(snaps(name), `${chunk}.json`);
    const result = await drive(chunk, script, path, jobs);
    return result && `${result.views} views ${result.seconds.toFixed(0)}s`;
  });
};

const commands: Record<string, (...given: string[]) => unknown> = {
  diff: (a, b) => {
    const ignored = new RegExp(`^(?:${values.ignore})$`);
    process.exitCode = diff(snaps(a), snaps(b), only, ignored) ? 0 : 1;
  },
  record,
  snap,
};
const run = commands[command ?? ""];
if (!run) {
  console.error(`Usage: bun tests/compare/compare.ts
  record <script>       record what every page shows and asks for
  snap <script> <name>  measure every page with a build
  diff <name> <name>    compare two builds
Options: --mode dark, --only <pattern>, --workers <n>, --shots, --resume, --ignore <pattern>
PT_OUT sets where the results go.`);
  process.exit(1);
}
await run(...args);
