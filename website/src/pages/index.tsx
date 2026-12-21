import type { WakuRouteConfig } from "fumapress";

import { Hero } from "../components/hero";
import { Shell } from "../landing/shell";

export function getConfig() {
  return {
    data: {
      title: "Proxmox Tweaks",
      description: "A userscript that redesigns the Proxmox VE web interface.",
    },
  } satisfies WakuRouteConfig;
}

export default function Home() {
  return (
    <Shell>
      <main className="mx-auto w-full max-w-[1200px] px-6 py-16">
        <Hero />
      </main>
    </Shell>
  );
}
