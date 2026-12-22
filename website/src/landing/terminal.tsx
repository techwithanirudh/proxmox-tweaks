"use client";
import { useEffect, useRef, useState } from "react";

const BANNER = [
  "Linux pt-test 7.0.14-35-pve #1 SMP PREEMPT_DYNAMIC PMX 7.0.14-35 x86_64",
  "",
  "This is a demo with sample data. Try pveversion, uptime, pct list or qm list.",
  "",
];

const ANSWERS: Record<string, string[]> = {
  help: ["Commands in this demo: pveversion, uptime, pct list, qm list, clear"],
  hostname: ["pt-test"],
  "pct list": [
    "VMID       Status     Lock         Name",
    "100        running                 web",
    "101        running                 db",
    "102        stopped                 made-here",
  ],
  pveversion: [
    "pve-manager/9.3.1/4cbab754a7da645d (running kernel: 7.0.14-35-pve)",
  ],
  "qm list": [
    "      VMID NAME                 STATUS     MEM(MB)    BOOTDISK(GB) PID",
    "       200 builder              running    2048              32.00 1187",
  ],
  uptime: [" 02:56:12 up  5:09,  1 user,  load average: 0.69, 0.66, 0.68"],
  whoami: ["root"],
};

const PROMPT = "root@pt-test:~# ";

/** The node's shell, with a handful of commands that answer from the sample data. */
export function Terminal() {
  const [lines, setLines] = useState(BANNER);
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
    const answer =
      ANSWERS[command] ??
      (command
        ? [`${command}: command not found. Type help to see the commands.`]
        : []);
    setLines([...lines, PROMPT + command, ...answer]);
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: a click anywhere in the terminal puts the cursor in its field, which has its own keys
    // biome-ignore lint/a11y/useKeyWithClickEvents: as above
    <div
      ref={box}
      onClick={() => field.current?.focus()}
      className="h-full overflow-auto rounded-lg bg-[oklch(0.13_0_0)] p-4 font-mono text-[12.5px] leading-5 text-[oklch(0.9_0_0)] ring ring-(--line)"
    >
      {lines.map((line, i) => (
        <div key={`${i}-${line}`} className="min-h-5 whitespace-pre-wrap">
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
        <span className="whitespace-pre text-[oklch(0.8_0.15_150)]">
          {PROMPT}
        </span>
        <input
          ref={field}
          aria-label="Shell command"
          autoComplete="off"
          spellCheck={false}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          className="min-w-0 flex-1 bg-transparent caret-[oklch(0.9_0_0)] outline-none"
        />
      </form>
    </div>
  );
}
