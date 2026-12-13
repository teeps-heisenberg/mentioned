"use client";

import { useEffect } from "react";
import { errorReference } from "@/lib/error-reference";

/** Replaces the root layout when the layout itself fails, so it brings its own document. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const reference = errorReference(error);

  return (
    <html lang="en">
      <body>
        <title>Something went wrong | Mentioned</title>
        <main>
          <h1>Something went wrong on our side</h1>
          <p>Nothing you did caused this. Trying again often works.</p>
          <button type="button" onClick={() => retry()}>
            Try again
          </button>
          {reference ? <p>Reference: {reference}</p> : null}
        </main>
      </body>
    </html>
  );
}
