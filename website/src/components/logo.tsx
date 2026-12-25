/** The mark is also the favicon, public/icon.svg. Change both together. */
export function Logo() {
  return (
    <span className="flex items-center gap-2 text-base font-semibold tracking-tight">
      <svg
        aria-hidden="true"
        className="size-6"
        viewBox="0 0 32 32"
        strokeWidth="2"
        strokeLinejoin="round"
      >
        <path d="M4 6v20l10-10Z" fill="#f97316" stroke="#f97316" />
        <path d="M28 6v20L18 16Z" fill="#fdba74" stroke="#fdba74" />
      </svg>
      Proxmox Tweaks
    </span>
  );
}
