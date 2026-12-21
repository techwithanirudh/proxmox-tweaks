import { asset } from "./asset";

/** The Overview's install buttons: the script itself, and the full guide. */
export function InstallButtons() {
  return (
    <div className="not-prose flex flex-wrap gap-2">
      <a
        className="pt-primary inline-flex items-center"
        href={asset("proxmox-tweaks.user.js")}
      >
        Install script
      </a>
      <a
        className="bg-fd-secondary inline-flex items-center border"
        href="/install"
      >
        Install guide
      </a>
    </div>
  );
}
