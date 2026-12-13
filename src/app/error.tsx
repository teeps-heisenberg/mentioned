"use client";

import { useEffect } from "react";
import { errorReference } from "@/lib/error-reference";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const reference = errorReference(error);

  return (
    <main>
      <h1>Something went wrong on our side</h1>
      <p>Nothing you did caused this. Trying again often works.</p>
      <button type="button" onClick={() => retry()}>
        Try again
      </button>
      {reference ? <p>Reference: {reference}</p> : null}
    </main>
  );
}
