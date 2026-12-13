"use client";

import { useState } from "react";

/** A buyer has no account. This link is how they open what they paid for somewhere else. */
export function PrivateLink({ publicId, linkKey }: { publicId: string; linkKey: string }) {
  const [state, setState] = useState<"ready" | "copied" | "failed">("ready");
  const path = `/r/${publicId}/open?key=${linkKey}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.origin + path);
      setState("copied");
    } catch {
      setState("failed");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-x-6">
      <button type="button" className="link min-h-11 font-semibold" onClick={copy}>
        Copy your private link
      </button>
      <p role="status" className="max-w-[40em] text-quiet">
        {state === "ready" ? "It opens the full report on another device." : null}
        {state === "copied"
          ? "Copied. Keep it safe: anyone who has it can read the full report."
          : null}
        {state === "failed" ? (
          <>
            Your browser did not let us copy. Copy the address of{" "}
            <a className="link" href={path}>
              this link
            </a>{" "}
            instead.
          </>
        ) : null}
      </p>
    </div>
  );
}
