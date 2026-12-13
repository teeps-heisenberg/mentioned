"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { z } from "zod";
import { trackSubmit } from "@/lib/analytics";
import { postJson } from "@/lib/api-client";
import { DescribeForm } from "./report/describe-form";

const created = z.object({ publicId: z.string().min(1) });

/** The way in for a business that has no website yet. */
export function NoWebsite() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="link min-h-11 font-semibold"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? "I have a website" : "No website? Describe your business"}
      </button>
      {open ? (
        <div className="mt-4">
          <DescribeForm
            action="Ask ChatGPT"
            onSubmit={async (description) => {
              trackSubmit("described");
              const result = await postJson("/api/audits", description, created);
              if (!result.ok) return result.message;
              router.push(`/r/${result.data.publicId}`);
              return null;
            }}
          />
        </div>
      ) : null}
    </>
  );
}
