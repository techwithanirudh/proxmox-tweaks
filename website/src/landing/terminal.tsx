"use client";
import { useEffect, useRef, useState } from "react";

const NODE = "pt-test";

const DEBIAN = [
  "Linux pt-test 7.0.14-35-pve #1 SMP PREEMPT_DYNAMIC PMX 7.0.14-35 (2026-12-14T19:49Z) x86_64",
  "",
  "This is a demo with sample data. Type help to see what it answers.",
  "",
];

const alpine = (host: string) => [
  "Welcome to Alpine Linux 3.23",
  `Kernel 7.0.14-35-pve on an x86_64 (${host})`,
  "",
];

const NODE_ANSWERS: Record<string, string[]> = {
  help: ["pveversion, uptime, pct list, qm list, hostname, whoami, clear"],
  "pct list": [
    "VMID       Status     Lock         Name",
    "100        running                 web",
    "101        running                 db",
    "102        running                 made-here",
  ],
  pveversion: [
    "pve-manager/9.3.1/4cbab754a7da645d (running kernel: 7.0.14-35-pve)",
  ],
  "qm list": [
    "      VMID NAME                 STATUS     MEM(MB)    BOOTDISK(GB) PID",
    "       200 builder              stopped    128                1.00 0",
  ],
  uptime: [" 11:56:12 up 18:56,  1 user,  load average: 0.70, 0.49, 0.41"],
};

const GUEST_ANSWERS: Record<string, string[]> = {
  "cat /etc/alpine-release": ["3.23.0"],
  help: ["uptime, cat /etc/alpine-release, hostname, whoami, clear"],
  uptime: [" 11:56:12 up 18:58,  load average: 0.02, 0.01, 0.00"],
};

/** The console, edge to edge as Proxmox shows it, with a handful of commands that answer from the sample data. */
export function Terminal({ host = NODE }: { host?: string }) {
  const node = host === NODE;
  const prompt = node ? `root@${host}:~# ` : `${host}:~# `;
  const [lines, setLines] = useState(node ? DEBIAN : alpine(host));
  const [input, setInput] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = box.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [lines]);

  const run = () => {
    const command = input.trim();
    setInput("");
    if (command === "clear") {
      setLines([]);
      return;
    }
    const answers: Record<string, string[]> = {
      hostname: [host],
      whoami: ["root"],
      ...(node ? NODE_ANSWERS : GUEST_ANSWERS),
    };
    const unknown = command
      ? [`${command}: command not found. Type help to see the commands.`]
      : [];
    setLines([...lines, prompt + command, ...(answers[command] ?? unknown)]);
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: a click anywhere in the terminal puts the cursor in its field, which has its own keys
    // biome-ignore lint/a11y/useKeyWithClickEvents: as above
    <div
      ref={box}
      onClick={() => field.current?.focus({ preventScroll: true })}
      className="h-full overflow-auto bg-black p-1 font-mono text-[15px] leading-[18px] text-white"
    >
      {lines.map((line, i) => (
        <div key={`${i}-${line}`} className="min-h-[18px] whitespace-pre-wrap">
          {line}
        </div>
      ))}
      <form
        className="flex"
        onSubmit={(event) => {
          event.preventDefault();
          run();
        }}
      >
        <span className="whitespace-pre">{prompt}</span>
        <input
          ref={field}
          aria-label="Shell command"
          autoCapitalize="off"
          autoComplete="off"
          spellCheck={false}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          className="min-w-0 flex-1 bg-transparent caret-white outline-none [caret-shape:block]"
        />
      </form>
    </div>
  );
}
