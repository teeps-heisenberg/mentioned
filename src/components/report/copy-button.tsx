"use client";

import { useState, type ReactNode } from "react";

/** A text link that copies something and says so beside it. */
export function CopyButton({
  text,
  label,
  ready = null,
  copied,
  failed = "Your browser did not let us copy.",
}: {
  text: () => string;
  label: string;
  ready?: ReactNode;
  copied: ReactNode;
  failed?: ReactNode;
}) {
  const [state, setState] = useState<"ready" | "copied" | "failed">("ready");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text());
      setState("copied");
    } catch {
      setState("failed");
    }
  }

  return (
    <div className="no-print flex flex-wrap items-center gap-x-6">
      <button type="button" className="link min-h-11 font-semibold" onClick={copy}>
        {label}
      </button>
      <p role="status" className="max-w-[40em] text-quiet">
        {{ ready, copied, failed }[state]}
      </p>
    </div>
  );
}
