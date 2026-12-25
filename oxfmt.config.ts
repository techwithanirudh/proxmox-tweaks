import { defineConfig } from "oxfmt";
import ultracite from "ultracite/oxfmt";

export default defineConfig({
  ...ultracite,
  ignorePatterns: [
    ...(ultracite.ignorePatterns ?? []),
    "src/scripts/types/ext.d.ts",
    "src/scripts/types/proxmox.d.ts",
    "website/src/landing/captures",
  ],
});
