import { asset } from "../components/asset";
import { Demo } from "./demo";
import { Features } from "./features";
import { Icon } from "./icon";
import { CSS } from "./style";

const SOURCE = "https://github.com/techwithanirudh/proxmox-tweaks";

function Hero() {
  return (
    <section className="flex flex-col items-center gap-10 pt-16 pb-20 sm:pt-20">
      <div className="flex flex-col items-center gap-4 text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-5xl">
          Proxmox Tweaks
        </h1>
        <p className="max-w-xl text-lg text-pretty text-(--subtle)">
          A cleaner interface for Proxmox VE.
        </p>
        <div className="flex flex-wrap justify-center gap-2 pt-2">
          <a className="pt-primary inline-flex items-center" href="#install">
            Install
          </a>
          <a
            className="bg-fd-secondary inline-flex items-center border"
            href={SOURCE}
          >
            <Icon name="github" />
            View source
          </a>
        </div>
      </div>
      <Demo />
    </section>
  );
}

const STEPS = [
  {
    body: (
      <>
        Install{" "}
        <a className="lp-link" href="https://www.tampermonkey.net">
          Tampermonkey
        </a>{" "}
        or{" "}
        <a className="lp-link" href="https://violentmonkey.github.io">
          Violentmonkey
        </a>{" "}
        in your browser. In Chromium browsers, Tampermonkey also needs its Allow
        User Scripts switch.
      </>
    ),
    title: "Add a userscript manager",
  },
  {
    body: (
      <>
        Open{" "}
        <a className="lp-link" href={asset("proxmox-tweaks.user.js")}>
          proxmox-tweaks.user.js
        </a>{" "}
        and confirm in the manager.
      </>
    ),
    title: "Install the script",
  },
  {
    body: (
      <>
        It runs on any{" "}
        <code className="font-mono text-[13px]">https://…:8006</code> address.
        For another port or a domain, read{" "}
        <a className="lp-link" href="/docs/install">
          Install
        </a>
        .
      </>
    ),
    title: "Reload Proxmox",
  },
];

function Install() {
  return (
    <section
      id="install"
      className="scroll-mt-20 border-t border-(--hairline) py-20"
    >
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-semibold tracking-tight">Install</h2>
        <p className="text-pretty text-(--subtle)">
          Tested on Proxmox VE 9.2 and 9.3 in Chromium browsers. It needs a
          window at least 1100 px wide.
        </p>
      </div>
      <ol className="mt-8 grid gap-4 md:grid-cols-3">
        {STEPS.map((step, i) => (
          <li key={step.title} className="lp-plain flex flex-col gap-2 p-5">
            <span className="flex size-7 items-center justify-center rounded-full bg-(--recessed) text-sm font-medium ring ring-(--line)">
              {i + 1}
            </span>
            <h3 className="mt-2 font-semibold">{step.title}</h3>
            <p className="text-sm leading-6 text-pretty text-(--subtle)">
              {step.body}
            </p>
          </li>
        ))}
      </ol>
      <div className="mt-6 flex flex-wrap gap-2">
        <a
          className="pt-primary inline-flex items-center"
          href={asset("proxmox-tweaks.user.js")}
        >
          Install the script
        </a>
        <a
          className="bg-fd-secondary inline-flex items-center border"
          href="/docs/install"
        >
          Read the install guide
        </a>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="flex flex-col justify-between gap-4 border-t border-(--hairline) py-8 text-sm text-(--subtle) sm:flex-row">
      <p className="max-w-md text-pretty">
        An unofficial, personal project under the MIT license. Not affiliated
        with Proxmox Server Solutions GmbH.
      </p>
      <nav aria-label="Footer" className="flex gap-5">
        <a className="hover:text-(--text)" href="/docs">
          Docs
        </a>
        <a className="hover:text-(--text)" href="/docs/install">
          Install guide
        </a>
        <a className="hover:text-(--text)" href={SOURCE}>
          Source
        </a>
      </nav>
    </footer>
  );
}

/** The home page: the hero holds a working copy of the restyled interface, and each feature a small one. */
export function Landing() {
  return (
    <div className="lp mx-auto w-full max-w-(--fd-layout-width) px-4">
      <style>{CSS}</style>
      <Hero />
      <section className="flex flex-col gap-8 border-t border-(--hairline) py-20">
        <h2 className="text-2xl font-semibold tracking-tight">What changes</h2>
        <Features />
      </section>
      <Install />
      <Footer />
    </div>
  );
}
