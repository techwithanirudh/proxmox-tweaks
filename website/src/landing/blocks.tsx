import type { ReactNode } from "react";

import { Icon } from "./icon";
import type { IconName } from "./icon";

/** A page's title and what it can do (components/_bars.scss). */
export function PageBar({
  title,
  count,
  children,
}: {
  title: string;
  count?: number;
  children?: ReactNode;
}) {
  return (
    <div className="lp-pagebar">
      <h2>
        {title}
        {count !== undefined && <span>{count}</span>}
      </h2>
      {children}
    </div>
  );
}

/** What a page shows when it has nothing to list. */
export function EmptyCard({
  icon,
  title,
  hint,
  children,
  bare = false,
}: {
  icon: IconName;
  title: string;
  hint?: string;
  children?: ReactNode;
  bare?: boolean;
}) {
  return (
    <div className={`lp-empty ${bare ? "bare" : ""}`}>
      <Icon name={icon} size={40} />
      <div>
        <h2>{title}</h2>
        {hint && <p>{hint}</p>}
      </div>
      {children}
    </div>
  );
}
