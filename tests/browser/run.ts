// Runs a program in a real browser with `aside repl`, and hands it files and takes its results over a
// local server, because a program there can't reach the disk.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const here = import.meta.dirname;

export interface Program {
  title: string;
  // Available to the program by name, on top of the ones below.
  constants: Record<string, unknown>;
  // What `read(name)` gives the program.
  files: Record<string, string>;
  // The program itself. `session.js` goes in front of it.
  code: string[];
  save: (name: string, body: Blob) => Promise<unknown>;
}

const serve = (
  files: Record<string, string>,
  save: Program["save"]
): ReturnType<typeof Bun.serve> =>
  Bun.serve({
    async fetch(request) {
      const name = decodeURIComponent(new URL(request.url).pathname.slice(1));
      if (request.method === "PUT") {
        await save(name, await request.blob());
        return new Response();
      }
      const path = files[name];
      return path
        ? new Response(Bun.file(path))
        : new Response(null, { status: 404 });
    },
    hostname: "127.0.0.1",
    port: 0,
  });

// Every line the program printed with `say`.
const linesOf = <Line>(output: string): Line[] => {
  try {
    const parts = JSON.parse(output).run.content as { text?: string }[];
    return parts
      .flatMap((part) => part.text?.split("\n") ?? [])
      .filter((line) => line.startsWith("OUT "))
      .map((line) => JSON.parse(line.slice(4)));
  } catch {
    return [];
  }
};

export const runInBrowser = async <Line>(program: Program) => {
  const { PT_HOST, PT_PW } = process.env;
  if (!PT_HOST || !PT_PW) {
    throw new Error(
      "Set PT_HOST to a test server and PT_PW to a file with its root password."
    );
  }
  const password = readFileSync(PT_PW, "utf-8").trim();
  const server = serve(
    {
      boot: join(here, "boot.js"),
      page: join(here, "page.js"),
      ...program.files,
    },
    program.save
  );
  const constants = Object.entries({
    BASE: `https://${PT_HOST}:8006`,
    PASSWORD: password,
    RUNNER: server.url.origin,
    ...program.constants,
  }).map(([name, value]) => `const ${name} = ${JSON.stringify(value)};`);
  const code = [join(here, "session.js"), ...program.code].map((path) =>
    readFileSync(path, "utf-8")
  );
  const browser = Bun.spawn(
    [
      "aside",
      "repl",
      "--json",
      "--agent",
      "claude-code",
      "--title",
      program.title,
      "--file",
      "-",
    ],
    {
      stderr: "pipe",
      stdin: new Blob([[...constants, ...code].join("\n")]),
      stdout: "pipe",
    }
  );
  const printed = await new Response(browser.stdout).text();
  const output = printed.replaceAll(password, "***");
  await server.stop();
  return { output, said: linesOf<Line>(output) };
};

// Works through `items`, several at a time. `work` may add more.
export const pool = async <T>(
  items: T[],
  workers: number,
  work: (item: T) => Promise<void>
) => {
  await Promise.all(
    Array.from({ length: workers }, async (_, i) => {
      await Bun.sleep(i * 1500);
      for (let item = items.shift(); item !== undefined; item = items.shift()) {
        await work(item);
      }
    })
  );
};
