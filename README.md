# Proxmox Tweaks

A userscript that restyles the Proxmox VE web interface.

> [!NOTE]
> Not affiliated with Proxmox Server Solutions GmbH.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="website/public/shots/after-dark.jpg">
  <img alt="A node's summary page" src="website/public/shots/after-light.jpg">
</picture>

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net) or [Violentmonkey](https://violentmonkey.github.io).
2. Open [proxmox-tweaks.user.js](https://proxmox-tweaks.vercel.app/proxmox-tweaks.user.js) and confirm.
3. Reload Proxmox.

The [docs](https://proxmox-tweaks.vercel.app) explain how to use another port or domain, how to update or remove the script, and what to check when something looks wrong.

## Develop

You need [Bun](https://bun.sh).

```sh
bun install
bun run build   # writes dist/proxmox-tweaks.user.js
bun run website # runs the site
```

[How it works](https://proxmox-tweaks.vercel.app/docs/how-it-works) explains the code, and [Contributing](https://proxmox-tweaks.vercel.app/docs/contributing) explains tests and releases.

## License

[MIT](LICENSE). The built script includes [Inter](https://github.com/rsms/inter) (SIL Open Font License 1.1) and icons from [Phosphor](https://github.com/phosphor-icons/core) (MIT).
