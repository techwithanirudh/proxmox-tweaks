import { asset } from "./asset";

const blurs = import.meta.glob<string>("../blur/*.jpg", {
  eager: true,
  import: "default",
  query: "?inline",
});

/**
 * A screenshot in the reader's theme, from public/shots. A 24px copy from src/blur shows, blurred, until it loads;
 * `priority` loads it ahead of everything else on the page.
 */
export function Shot({
  name,
  alt,
  width = 1440,
  height = 900,
  priority = false,
}: {
  name: string;
  alt: string;
  width?: number;
  height?: number;
  priority?: boolean;
}) {
  return ["light", "dark"].map((theme) => (
    <img
      key={theme}
      src={asset(`shots/${name}-${theme}.jpg`)}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      draggable={false}
      style={{
        background: `url(${blurs[`../blur/${name}-${theme}.jpg`]}) center / cover`,
      }}
      className={`${theme === "light" ? "dark:hidden" : "hidden dark:block"} w-full`}
    />
  ));
}
