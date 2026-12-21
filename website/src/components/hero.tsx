import { Compare } from "./compare";
import { InstallButtons } from "./install";

/** The top of the Overview: what it is, how to get it, and the stock page beside the restyled one. */
export function Hero() {
  return (
    <section className="pt-hero not-prose flex flex-col gap-4 pb-6">
      <h1 className="text-[1.75em] leading-normal font-semibold">
        Proxmox Tweaks
      </h1>
      <p className="text-fd-muted-foreground text-lg text-pretty">
        A userscript that redesigns the Proxmox VE web interface. It runs in
        your browser and installs nothing on the server.
      </p>
      <div className="pt-2">
        <InstallButtons />
      </div>
      <div className="mt-4">
        <Compare />
      </div>
    </section>
  );
}
