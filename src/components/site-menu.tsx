"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { CheckLink } from "./check-link";
import { HELP_LINKS, PRODUCT_LINKS } from "./site-links";

/** The same links as the wide header, for a phone or a small tablet. */
export function SiteMenu() {
  const id = useId();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const onKey = ({ key }: KeyboardEvent) => {
      if (key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="no-print lg:hidden">
      <button
        ref={button}
        type="button"
        className="-mr-3 inline-flex min-h-11 items-center gap-2.5 px-3 font-semibold"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        {open ? "Close" : "Menu"}
        <svg aria-hidden="true" viewBox="0 0 20 14" className="h-3.5 w-5" stroke="currentColor" strokeWidth="2.5">
          <path
            d="M0 3H20"
            className="origin-center transition-transform duration-200"
            style={{ transform: open ? "translateY(4px) rotate(45deg)" : undefined, transformBox: "fill-box" }}
          />
          <path
            d="M0 11H20"
            className="origin-center transition-transform duration-200"
            style={{ transform: open ? "translateY(-4px) rotate(-45deg)" : undefined, transformBox: "fill-box" }}
          />
        </svg>
      </button>
      <nav
        id={id}
        aria-label="Main"
        hidden={!open}
        className="absolute inset-x-0 top-full max-h-[calc(100dvh-100%)] overflow-y-auto border-b border-line bg-paper"
      >
        <ul className="page pb-8">
          {[...PRODUCT_LINKS, ...HELP_LINKS].map(({ href, label }) => (
            <li key={href} className="border-b border-line">
              <Link
                href={href}
                onClick={close}
                className="flex min-h-14 items-center text-lead leading-none font-semibold"
              >
                {label}
              </Link>
            </li>
          ))}
          <li className="pt-6">
            <CheckLink className="button w-full" onLeave={close}>
              Check my website
            </CheckLink>
          </li>
        </ul>
      </nav>
    </div>
  );
}
