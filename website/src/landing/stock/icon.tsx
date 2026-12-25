import type { ReactNode } from "react";

import { GLYPHS } from "./data";

const line = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
} as const;

/** The icons Proxmox adds to Font Awesome, redrawn on a 16px grid. */
const OWN: Record<string, ReactNode> = {
  alpine: (
    <path
      fillRule="evenodd"
      d="M4 1h8l4 7-4 7H4L0 8zM3 10.5h2L7.5 7l3.3 3.5H13L9.5 6.5 8.5 7.5 7 5.5z"
    />
  ),
  ceph: (
    <g {...line}>
      <path d="M4.5 13.5a6.5 6.5 0 1 1 7 0M6 10.8a3.5 3.5 0 1 1 4 0" />
      <circle cx="8" cy="8" r="1" fill="currentColor" />
      <path d="M8 10v5" />
    </g>
  ),
  cpu: (
    <>
      <path d="M4 0h1v2H4zm3 0h1v2H7zm3 0h1v2h-1zM4 14h1v2H4zm3 0h1v2H7zm3 0h1v2h-1zM0 4h2v1H0zm0 3h2v1H0zm0 3h2v1H0zm14-6h2v1h-2zm0 3h2v1h-2zm0 3h2v1h-2z" />
      <path fillRule="evenodd" d="M2 2h12v12H2zm1.5 1.5v9h9v-9z" />
      <path d="M5 5h6v6H5z" />
    </>
  ),
  days: (
    <>
      <path
        fillRule="evenodd"
        d="M0 1h3v1.5h2V1h6v1.5h2V1h3v14H0zm1 4v9h14V5z"
      />
      <path d="M6 6.5h1.7v1.7H6zm2.8 0h1.7v1.7H8.8zm2.8 0h1.7v1.7h-1.7zM3.2 9.2h1.7v1.7H3.2zm2.8 0h1.7v1.7H6zm2.8 0h1.7v1.7H8.8zm2.8 0h1.7v1.7h-1.7zM3.2 11.7h1.7v1.7H3.2zm2.8 0h1.7v1.7H6zm2.8 0h1.7v1.7H8.8z" />
    </>
  ),
  debian: (
    <path
      {...line}
      stroke="#d70a53"
      d="M9.5 8.5c-2 .5-2.5-2-.5-2.5 3 0 3 4.5-.5 4.5C4 10.5 3.5 3 9 2.5c4.5 0 5.5 5 3 7.5M4 5c-2 5 1 9 3 10"
    />
  ),
  die: (
    <>
      <rect x="1.75" y="1.75" width="12.5" height="12.5" rx="2" {...line} />
      <path d="M4 4h2v2H4zm6 0h2v2h-2zM7 7h2v2H7zm-3 3h2v2H4zm6 0h2v2h-2z" />
    </>
  ),
  disc: (
    <g {...line}>
      <circle cx="8" cy="8" r="6.5" />
      <circle cx="8" cy="8" r="2" />
    </g>
  ),
  novnc: (
    <>
      <path d="M0 0h16v16H0z" fill="#1a1a1a" />
      <path
        d="M2 2v4M2 2l3 4V2M7 2h3v4H7z"
        fill="none"
        stroke="#0a0"
        strokeWidth="1.2"
      />
      <path
        d="M1 9l1.7 5L4.5 9M6 14V9l3 5V9M14.5 9.5h-3v4h3"
        fill="none"
        stroke="#ff0"
        strokeWidth="1.2"
      />
    </>
  ),
  openid: (
    <path {...line} d="M8 2v12C-1 13-1 6 8 5.5c3 0 5 1 6 2.5m1-3v3.5h-4" />
  ),
  pci: (
    <>
      <path {...line} d="M1 2h1.5v12M4 4.5h11v6H4z" />
      <path d="M6 12h3v2H6zm4 0h4v2h-4z" />
    </>
  ),
  proxmox: (
    <>
      <path d="M1 3h3l4 4 4-4h3l-5 5 5 5h-3L8 9l-4 4H1l5-5z" fill="#e57000" />
      <path d="M5 1h2l1 1.5L9 1h2L8 5zM5 15h2l1-1.5L9 15h2l-3-4z" />
    </>
  ),
  ram: (
    <path
      fillRule="evenodd"
      d="M0 4h16v3h-1v2h1v3H0V9h1V7H0zm1.5 1.5v5h13v-5zM3 6.5h2v3H3zm3.5 0h2v3h-2zm3.5 0h2v3h-2zM13 6.5h.8v3H13z"
    />
  ),
  sdn: (
    <>
      <path {...line} d="M8 5v3M3 11V8h10v3" />
      <path d="M5.5 1h5v4h-5zM.5 11h5v4h-5zM10.5 11h5v4h-5z" />
    </>
  ),
  serial: (
    <>
      <path {...line} d="M1.5 4.5h13l-2 7h-9z" />
      <path d="M4 6h1.5v1.5H4zm3.2 0h1.5v1.5H7.2zm3.2 0H12v1.5h-1.5zM5.6 8.5h1.5V10H5.6zm3.3 0h1.5V10H8.9z" />
    </>
  ),
  spice: (
    <>
      <path d="M1 2h13v9H1z" fill="#8a9bb0" />
      <path d="M2.2 3.2h10.6v6.6H2.2z" fill="#33507f" />
      <path d="M5.5 11h4l1 2.5h-6z" fill="#8a9bb0" />
    </>
  ),
  wired: (
    <>
      <path {...line} d="M8 5v3M3 11V8h10v3" />
      <path
        fillRule="evenodd"
        d="M5 1h6v4.5H5zm1.5 1.3v1.9h3V2.3zM0 10.5h6V15H0zm1.5 1.3v1.9h3v-1.9zM10 10.5h6V15h-6zm1.5 1.3v1.9h3v-1.9z"
      />
    </>
  ),
  xterm: (
    <>
      <path d="M1 2h4l10 12h-4z" fill="#19465a" />
      <path d="M12 2h3L4 14H1z" fill="#3fa9c9" />
    </>
  ),
};

/** An icon by its Font Awesome name. " lxc" after the name puts a small cube over its corner. */
export function Fa({
  name,
  className = "",
}: {
  name: string;
  className?: string;
}) {
  const [icon = "", cube] = name.split(" ");
  const own = OWN[icon];
  if (own) {
    return (
      <svg
        viewBox="0 0 16 16"
        fill="currentColor"
        aria-hidden="true"
        className={`st-fa own ${className}`}
      >
        {own}
      </svg>
    );
  }
  return (
    <span aria-hidden="true" className={`st-fa ${className}`}>
      {GLYPHS[icon]}
      {cube && <i className="cube">{GLYPHS.cube}</i>}
    </span>
  );
}
