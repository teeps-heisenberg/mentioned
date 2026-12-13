"use client";

import { useEffect } from "react";
import { track } from "@/lib/analytics";
import { referrerType } from "@/lib/analytics-rules";

let counted = false;

/** Counts a visit to the landing page, once, with the kind of place it came from. */
export function Landed() {
  useEffect(() => {
    if (counted) return;
    counted = true;
    track("landed", { referrer_type: referrerType(document.referrer, window.location.hostname) });
  }, []);
  return null;
}
