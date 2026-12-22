const SHAPES = {
  close: "M5.5 5.5l5 5m0-5l-5 5",
  down: "M5 6.8l3 3 3-3",
  minus: "M5 8h6",
  undo: "M2.9 2.6v3.7h3.7M3.3 6.1a5.5 5.5 0 1 1 .3 4.3",
  up: "M5 9.2l3-3 3 3",
  right: "M6.8 5l3 3-3 3",
};

/** A small round button in a title bar. */
export function Tool({
  kind,
  label,
  off = false,
  onPress,
}: {
  kind: keyof typeof SHAPES;
  label: string;
  off?: boolean;
  onPress?: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={off}
      onClick={onPress}
      className="st-tool"
    >
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        {kind !== "undo" && (
          <circle cx="8" cy="8" r="7.5" fill="none" stroke="currentColor" />
        )}
        <path
          d={SHAPES[kind]}
          fill="none"
          stroke="currentColor"
          strokeWidth={kind === "undo" ? 2 : 1}
        />
      </svg>
    </button>
  );
}
