"use client";

import { useEffect, useState } from "react";

/** A full report is long, so its parts stay one press away, and the bar says where you are. */
export function Contents({ sections }: { sections: readonly { id: string; label: string }[] }) {
  const [current, setCurrent] = useState<string | null>(null);
  const ids = sections.map(({ id }) => id).join(" ");

  useEffect(() => {
    // The part that crosses a line near the top of the screen is the one being read.
    const seen = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting) setCurrent(target.id);
          else setCurrent((id) => (id === target.id ? null : id));
        }
      },
      { rootMargin: "-20% 0px -79% 0px" },
    );
    for (const id of ids.split(" ")) {
      const section = document.getElementById(id);
      if (section) seen.observe(section);
    }
    return () => seen.disconnect();
  }, [ids]);

  return (
    <nav
      aria-label="Parts of this report"
      className="sticky top-0 z-20 border-y border-line bg-paper"
    >
      <ul className="page flex gap-x-6 overflow-x-auto sm:gap-x-10">
        {sections.map(({ id, label }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={current === id ? "true" : undefined}
              className={`flex min-h-12 items-center border-y-[3px] border-t-transparent font-semibold -outline-offset-3 ${
                current === id ? "border-b-text" : "border-b-transparent text-quiet hover:text-text"
              }`}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
