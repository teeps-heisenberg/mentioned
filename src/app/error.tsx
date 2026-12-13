"use client";

import { useEffect } from "react";
import { MessagePage } from "@/components/message-page";
import { SiteHeader } from "@/components/site-header";
import { errorReference } from "@/lib/error-reference";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <>
      <SiteHeader />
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
    </>
  );
}
