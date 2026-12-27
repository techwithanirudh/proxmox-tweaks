#!/bin/sh
# Puts the script, the userstyle and the licenses of what they contain next to the site.
set -e
out=website/dist/public
cp dist/proxmox-tweaks.user.js dist/proxmox-tweaks-lite.user.css LICENSE "$out/"
# Versions before 0.7.0 look for updates under the old name.
cp dist/proxmox-tweaks.user.js "$out/proxmox-restyled.user.js"
cp node_modules/@fontsource-variable/inter/LICENSE "$out/LICENSE-Inter.txt"
cp node_modules/@phosphor-icons/core/LICENSE "$out/LICENSE-Phosphor.txt"
