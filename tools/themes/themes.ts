import { readPalette } from "../../src/scripts/shell/palette.ts";

const PRESETS = [
  "claude",
  "vercel",
  "t3-chat",
  "supabase",
  "catppuccin",
  "graphite",
  "nature",
  "caffeine",
  "ocean-breeze",
  "amethyst-haze",
  "cosmic-night",
  "soft-pop",
];

const palettes = await Promise.all(
  PRESETS.map(async (name) => {
    const answer = await fetch(`https://tweakcn.com/r/themes/${name}.json`);
    const palette = readPalette(await answer.json());
    if (!palette) {
      throw new Error(`tweakcn has no usable theme called ${name}`);
    }
    return palette;
  })
);
await Bun.write(
  `${import.meta.dirname}/../../src/scripts/shell/presets.json`,
  `${JSON.stringify(palettes, null, 2)}\n`
);
