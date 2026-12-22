import type { Opened } from "./types";

type Task = Extract<Opened, { kind: "task" }>;

/** What Proxmox calls the tasks the demo lists. */
const TYPES: [name: RegExp, type: string][] = [
  [/^CT .*Create$/, "vzcreate"],
  [/^CT .*Start$/, "vzstart"],
  [/^CT .*Shutdown$/, "vzshutdown"],
  [/^CT .*Stop$/, "vzstop"],
  [/^CT .*Reboot$/, "vzreboot"],
  [/^VM .*Create$/, "qmcreate"],
  [/^VM .*Start$/, "qmstart"],
  [/^VM .*Shutdown$/, "qmshutdown"],
  [/^VM .*Stop$/, "qmstop"],
  [/^VM .*Reboot$/, "qmreboot"],
  [/^VM .*Reset$/, "qmreset"],
  [/Backup/, "vzdump"],
  [/Shell$/, "vncshell"],
];

const secondsOf = (time: string) => {
  const [h = 0, m = 0, s = 0] = time.slice(-8).split(":").map(Number);
  return h * 3600 + m * 60 + s;
};

/** The log of a task. */
export function outputOf({ text, output }: Task) {
  if (output) {
    return output;
  }
  if (/(Console|Shell)$/.test(text)) {
    return "client connection: 127.0.0.1:48270\nTASK OK";
  }
  if (text.endsWith("Backup")) {
    const id = /\d+/.exec(text)?.[0] ?? "100";
    return [
      `INFO: starting new backup job: vzdump ${id} --mode snapshot --storage local --compress zstd`,
      `INFO: Starting Backup of VM ${id}`,
      "INFO: status = running",
      "INFO: backup mode: snapshot",
      "INFO: creating vzdump archive",
      "INFO: archive file size: 4MB",
      `INFO: Finished Backup of VM ${id} (00:00:39)`,
      "INFO: Backup job finished successfully",
      "TASK OK",
    ].join("\n");
  }
  return "TASK OK";
}

/** The rows of a task's Status page. */
export function statusOf(task: Task): [name: string, value: string][] {
  const type = TYPES.find(([name]) => name.test(task.text))?.[1] ?? "vncproxy";
  const failed = task.output?.startsWith("TASK ERROR: ");
  const seconds = Math.max(0, secondsOf(task.end) - secondsOf(task.start));
  return [
    ["Status", `stopped: ${failed ? task.output?.slice(12) : "OK"}`],
    ["Task type", type],
    ["User name", "root@pam"],
    ["Node", "pt-test"],
    ["Process ID", "648276"],
    ["Start time", task.start],
    ["End time", task.end],
    ["Duration", seconds ? `${seconds}s` : "<0.1s"],
  ];
}

/** What a service wrote to the system log since the node started. */
export function linesOf(name: string): [string, string, string][] {
  const unit = `${name}.service`;
  const own: [string, string, string][] =
    name === "chrony"
      ? [
          ["Dec 22 10:57:41", "chronyd[659]", "Loaded 0 symmetric keys"],
          [
            "Dec 22 10:57:41",
            "chronyd[659]",
            "Using leap second list /usr/share/zoneinfo/leap-seconds.list",
          ],
          [
            "Dec 22 10:57:41",
            "chronyd[659]",
            "Loaded seccomp filter (level 1)",
          ],
          [
            "Dec 22 10:57:49",
            "chronyd[659]",
            "Selected source 2.debian.pool.ntp.org",
          ],
        ]
      : [];
  return [
    ["Dec 22 10:57:40", "systemd[1]", `Starting ${unit}...`],
    ...own,
    ["Dec 22 10:57:50", "systemd[1]", `Started ${unit}.`],
  ];
}
