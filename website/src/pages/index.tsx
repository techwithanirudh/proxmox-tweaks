import type { WakuRouteConfig } from "fumapress";

import { Landing } from "../landing/landing";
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
      <main className="w-full">
        <Landing />
      </main>
    </Shell>
  );
}
