"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { CopyButton, useCopy } from "./copy-button";

/**
 * A buyer has no account. This link is how they open what they paid for somewhere else, so the
 * page asks them to save it, once, and after that only offers it.
 */
export function PrivateLink({
  publicId,
  linkKey,
  name,
}: {
  publicId: string;
  linkKey: string;
  name: string;
}) {
  const path = `/r/${publicId}/open?key=${linkKey}`;
  const address = () => window.location.origin + path;
  const failed = (
    <>
      Your browser did not let us copy. Copy the address of{" "}
      <a className="link" href={path}>
        this link
      </a>{" "}
      instead.
    </>
  );
  const isSaved = useSyncExternalStore(
    neverChanges,
    () => wasSaved(publicId),
    () => true,
  );
  if (!isSaved) {
    return <SaveLink publicId={publicId} address={address} name={name} failed={failed} />;
  }
  return (
    <CopyButton
      text={address}
      label="Copy your private link"
      ready="It opens the full report on another device."
      copied="Copied. Keep it safe: anyone who has it can read the full report."
      failed={failed}
    />
  );
}

/** Only ever drawn in the browser, so it may ask for the address of the page. */
function SaveLink({
  publicId,
  address,
  name,
  failed,
}: {
  publicId: string;
  address: () => string;
  name: string;
  failed: ReactNode;
}) {
  const { state, copy } = useCopy(address);
  const [mailed, setMailed] = useState(false);

  async function onCopy() {
    setMailed(false);
    if (await copy()) remember(publicId);
  }
  const subject = encodeURIComponent(`My report about ${name}`);
  const mail = `mailto:?subject=${subject}&body=${encodeURIComponent(address())}`;

  const note = {
    ready: "Anyone who has it can read the full report.",
    copied: "Copied. Now paste it somewhere you will find it again.",
    failed,
  }[state];
  return (
    <section
      aria-labelledby="save-link"
      className="no-print mt-8 max-w-[44rem] bg-paper-sunk px-6 py-6 sm:px-8"
    >
      <h2 id="save-link" className="text-lead font-bold">
        Save your private link
      </h2>
      <p className="mt-2 max-w-[40em]">
        You have no account, so this link is how you open the full report on another device, or here
        after you clear your browser.
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
        <button type="button" className="button button-small" onClick={onCopy}>
          Copy your private link
        </button>
        <a
          className="link inline-flex min-h-11 items-center font-semibold"
          href={mail}
          onClick={() => setMailed(true)}
        >
          Email it to yourself
        </a>
      </div>
      <p role="status" className="mt-3 max-w-[40em] text-quiet">
        {mailed ? "Your mail app should open now. If it does not, copy the link instead." : note}
      </p>
    </section>
  );
}

const storageKey = (publicId: string) => `link-saved:${publicId}`;
const neverChanges = () => () => {};

/** Read once per visit, so the note that says "Copied" is not taken away while it is being read. */
const savedAtStart = new Map<string, boolean>();

function wasSaved(publicId: string): boolean {
  const known = savedAtStart.get(publicId);
  if (known !== undefined) return known;
  let saved = false;
  try {
    saved = localStorage.getItem(storageKey(publicId)) !== null;
  } catch {
    // Storage is blocked. Then we remind them on every visit, which is better than never.
  }
  savedAtStart.set(publicId, saved);
  return saved;
}

function remember(publicId: string) {
  try {
    localStorage.setItem(storageKey(publicId), "1");
  } catch {
    // See above.
  }
}
