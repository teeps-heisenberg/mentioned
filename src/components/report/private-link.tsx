"use client";

import { CopyButton } from "./copy-button";

/** A buyer has no account. This link is how they open what they paid for somewhere else. */
export function PrivateLink({ publicId, linkKey }: { publicId: string; linkKey: string }) {
  const path = `/r/${publicId}/open?key=${linkKey}`;
  return (
    <CopyButton
      text={() => window.location.origin + path}
      label="Copy your private link"
      ready="It opens the full report on another device."
      copied="Copied. Keep it safe: anyone who has it can read the full report."
      failed={
        <>
          Your browser did not let us copy. Copy the address of{" "}
          <a className="link" href={path}>
            this link
          </a>{" "}
          instead.
        </>
      }
    />
  );
}
