/**
 * Writes TypeScript types for Ext JS and Proxmox's own classes, read from the files a Proxmox server
 * ships. Run it for a new Proxmox version, then `bun run typecheck` lists what that version changed.
 *
 *   bun tools/types/types.ts <folder with ext-all-debug.js, proxmoxlib.js and pvemanagerlib.js>
 */
import { classes } from "./classes.ts";
import { definitionsIn, fill, register } from "./definitions.ts";
import { valueOf } from "./source.ts";
import { write } from "./write.ts";

/** These are in globals.d.ts. */
const BY_HAND = new Set(["Ext.ComponentQuery"]);

const [folder] = process.argv.slice(2);
if (!folder) {
  console.error(
    "Usage: bun tools/types/types.ts <folder with ext-all-debug.js, proxmoxlib.js and pvemanagerlib.js>"
  );
  process.exit(1);
}
const definitions = [
  "ext-all-debug.js",
  "proxmoxlib.js",
  "pvemanagerlib.js",
].flatMap((file) => definitionsIn(`${folder}/${file}`));
const [overrides, defined] = [true, false].map((wanted) =>
  definitions.filter(({ object }) => !!valueOf(object, "override") === wanted)
);
for (const definition of defined) {
  register(definition);
}
for (const definition of [...defined, ...overrides]) {
  fill(definition);
}
const all = [...classes.values()].filter(({ name }) => !BY_HAND.has(name));
write(
  "ext.d.ts",
  all.filter(({ name }) => name.startsWith("Ext.")),
  "ExtWidgets"
);
write(
  "proxmox.d.ts",
  all.filter(({ name }) => /^(PVE|Proxmox)\./.test(name)),
  "ProxmoxWidgets"
);
console.log(`${all.length} classes`);
