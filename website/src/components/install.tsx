import github from "@phosphor-icons/core/assets/regular/github-logo.svg?raw";

/** The Overview's buttons: jump to its install steps, or read the code on GitHub. */
export function InstallButtons() {
  return (
    <div className="not-prose flex flex-wrap gap-2">
      <a className="pt-primary inline-flex items-center" href="#install">
        Install
      </a>
      <a
        className="bg-fd-secondary inline-flex items-center border"
        href="https://github.com/techwithanirudh/proxmox-tweaks"
      >
        <span
          className="pt-icon"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: a Phosphor SVG from node_modules, not user input
          dangerouslySetInnerHTML={{ __html: github }}
        />
        View source
      </a>
    </div>
  );
}
