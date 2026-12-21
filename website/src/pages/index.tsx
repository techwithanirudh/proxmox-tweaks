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
      <main className="mx-auto w-full max-w-(--fd-layout-width) px-4 py-16">
        <Hero />
      </main>
    </Shell>
  );
}
