"use client";

import Link from "next/link";
import type { ReactNode } from "react";

/** The id of the website field at the top of the landing page. */
export const WEBSITE_FIELD = "website";

/** Leads to the website field, and puts the caret in it when it is on this page. */
export function CheckLink({
  className,
  onLeave,
  children,
}: {
  className: string;
  onLeave?: () => void;
  children: ReactNode;
}) {
  return (
    <Link
      href={`/#${WEBSITE_FIELD}`}
      className={className}
      onClick={() => {
        onLeave?.();
        document.getElementById(WEBSITE_FIELD)?.focus({ preventScroll: true });
      }}
    >
      {children}
    </Link>
  );
}
