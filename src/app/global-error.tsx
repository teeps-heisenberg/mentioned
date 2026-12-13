"use client";

import { useEffect } from "react";
import { MessagePage } from "@/components/message-page";
import { errorReference } from "@/lib/error-reference";
import { fontVariables } from "./fonts";
import "./globals.css";

/** Replaces the root layout when the layout itself fails, so it brings its own document. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en" className={fontVariables}>
      <body>
        <title>Something went wrong | Mentioned</title>
        <MessagePage
          title="Something went wrong on our side."
          reference={errorReference(error)}
          action={
            <button type="button" className="button" onClick={() => retry()}>
              Try again
            </button>
          }
        >
          Nothing you did caused this. Trying again often works.
        </MessagePage>
      </body>
    </html>
  );
}
