// Compares two builds of the userscript on a test server, element by element.
//
//   bun tests/compare/compare.ts record <build.user.js>          save the server's answers, once
//   bun tests/compare/compare.ts snap <build.user.js> <name>     save what that build looks like
//   bun tests/compare/compare.ts diff <name> <name>              list every difference
//
// Needs PT_HOST, PT_PW (a file with the root password) and PT_OUT (a folder for the recordings).
// Options: --mode dark, --only <regex>, --workers 4, --shots, --resume,
// --ignore <regex> for class names that one of the two builds no longer sets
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
  // The dialog each step opened.
  keys?: Record<string, string | null>;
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
    workers: { default: "4", type: "string" },
  },
});
const [command, ...args] = positionals;
const here = import.meta.dirname;
const out = resolve(process.env.PT_OUT ?? join(here, "out"));
const only = new RegExp(values.only);
const workers = Number(values.workers);
const tapes = join(out, "tapes");
const tapeOf = (chunk: string) => join(tapes, `${chunk}.json`);
const snaps = (name: string) => join(out, "snaps", `${name}-${values.mode}`);
const readJson = <T>(path: string): T =>
  JSON.parse(readFileSync(path, "utf-8"));

// Runs one chunk of work in the browser. `script` is the build, `result` where its findings go.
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
      LIMIT: 95_000,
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
    }
  }
  const done = said.find((line) => line.done);
  if (!done) {
    console.log(chunk, output.slice(-600));
  }
  return done;
};

// Works through `queue`, and gives what fails two more tries.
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

// The same dialog opens from many pages. Keeps the first one.
const dropRepeats = () => {
  const seen = new Set<string>();
  for (const name of chunks()) {
    const chunk = readJson<{ jobs: Job[] }>(tapeOf(name));
    for (const job of chunk.jobs) {
      const { from = 0, keys = {}, to = 0 } = job;
      job.steps = job.steps?.filter((_, i) => {
        if (i < from || i >= to) {
          return false;
        }
        const key = keys[i]?.replaceAll(/\d+/g, "#");
        const isRepeat = key !== undefined && seen.has(key);
        if (key) {
          seen.add(key);
        }
        return !isRepeat;
      });
      delete job.from;
      delete job.keys;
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
      queue.unshift({ ...job, from: job.to, keys: {}, resumed: true });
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
await commands[command ?? ""]?.(...args);
