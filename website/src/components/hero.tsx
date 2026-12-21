import { Compare } from "./compare";
import { InstallButtons } from "./install";

/** The top of the Overview: what it is, how to get it, and the stock page beside the restyled one. */
export function Hero() {
  return (
    <section className="pt-hero not-prose flex flex-col gap-5 pb-6">
      <h1 className="text-4xl font-semibold tracking-tight text-balance md:text-5xl">
        Proxmox VE, restyled
      </h1>
      <p className="text-fd-muted-foreground max-w-2xl text-lg text-pretty">
        Tabs in place of the second sidebar, a quick search that shows status,
        and dialogs split into groups. It runs in your browser and installs
        nothing on the server.
      </p>
      <InstallButtons />
      <div className="mt-4">
        <Compare />
      </div>
    </section>
  );
}
