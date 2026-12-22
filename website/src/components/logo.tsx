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
        <path
          d="M20.5 5h7l-5.78 7.94-3.5-4.81ZM11.5 27h-7l5.78-7.94 3.5 4.81Z"
          fill="currentColor"
          stroke="currentColor"
        />
        <path d="M4.5 5h7l16 22h-7Z" fill="#f97316" stroke="#f97316" />
      </svg>
      Proxmox Tweaks
    </span>
  );
}
