"use client";

import { useState } from "react";
import { track } from "@/lib/analytics";

/** Phones open their own share sheet. Everywhere else the link is copied. */
export function ShareButton({ title, full }: { title: string; full: boolean }) {
  const [state, setState] = useState<"ready" | "copied" | "failed">("ready");

  async function share() {
    const url = window.location.origin + window.location.pathname;
    if (typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title, url });
        track("report_shared", { method: "device" });
        return;
      } catch (error) {
        // They closed the sheet. Anything else falls through to copying.
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setState("copied");
      track("report_shared", { method: "copy" });
    } catch {
      setState("failed");
    }
  }

  return (
    <div className="no-print flex flex-wrap items-center gap-x-6">
      <button type="button" className="link min-h-11 font-semibold" onClick={share}>
        Share this report
      </button>
      <p role="status" className="text-quiet">
        {state === "copied"
          ? full
            ? "Link copied. It opens the free report, not the one you paid for."
            : "Link copied. Anyone who has it can read this report."
          : null}
        {state === "failed" ? "Copy the address of this page to share it." : null}
      </p>
    </div>
  );
}
