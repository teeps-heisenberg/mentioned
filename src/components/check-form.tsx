"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, type FormEvent } from "react";
import { z } from "zod";
import { parseWebsite } from "@/lib/url";

const created = z.object({ publicId: z.string().min(1) });
const failed = z.object({ error: z.object({ message: z.string().min(1) }) });

const GENERIC_ERROR = "Something went wrong on our side. Please try again.";
const OFFLINE_ERROR = "We could not reach the server. Check your connection and try again.";

/**
 * The one thing to do on the landing page. What you type is marked with the highlighter as you
 * type it, because it is you. On the highlighter-coloured closing section (`onYou`) the whole
 * ground is the mark already.
 */
export function CheckForm({ onYou = false }: { onYou?: boolean }) {
  const id = useId();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function fail(message: string) {
    setError(message);
    setPending(false);
    input.current?.focus();
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const url = typed.trim();
    if (!url) return fail("Type your website address first.");
    const website = parseWebsite(url);
    if (!website.ok) {
      return fail(
        website.reason === "blocked"
          ? "That is not a public website address."
          : "That does not look like a website address. Try something like example.com.",
      );
    }

    setError(null);
    setPending(true);
    try {
      const response = await fetch("/api/audits", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const problem = failed.safeParse(body);
        return fail(problem.success ? problem.data.error.message : GENERIC_ERROR);
      }
      const audit = created.safeParse(body);
      if (!audit.success) return fail(GENERIC_ERROR);
      router.push(`/r/${audit.data.publicId}`);
    } catch {
      fail(OFFLINE_ERROR);
    }
  }

  const ink = onYou ? "border-on-you text-on-you" : "border-text";
  const quiet = onYou ? "placeholder:text-on-you/70" : "placeholder:text-quiet";

  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor={id} className="block text-small font-semibold">
        Your website
      </label>
      <div className={`flex flex-col sm:flex-row sm:items-end sm:border-b-[3px] ${ink}`}>
        <div
          className={`relative min-w-0 flex-1 overflow-hidden border-b-[3px] text-title font-semibold sm:border-b-0 ${ink}`}
        >
          <span aria-hidden="true" className="block whitespace-pre py-3 text-transparent">
            {typed ? (
              <span className={onYou ? "" : "mark-you text-transparent"}>{typed}</span>
            ) : (
              " "
            )}
          </span>
          <input
            ref={input}
            id={id}
            name="website"
            type="text"
            inputMode="url"
            autoComplete="url"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={2000}
            placeholder="example.com"
            value={typed}
            onChange={(event) => {
              setTyped(event.target.value);
              if (error) setError(null);
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            className={`absolute inset-0 w-full bg-transparent px-[0.06em] tracking-[inherit] caret-instead outline-none ${
              typed ? "text-on-you" : ""
            } ${quiet}`}
          />
        </div>
        <button
          type="submit"
          disabled={pending}
          aria-busy={pending}
          className="button mt-4 w-full sm:mt-0 sm:mb-2 sm:w-auto"
        >
          {pending ? "Opening your report" : "Check my website"}
        </button>
      </div>
      <p
        id={`${id}-error`}
        role="alert"
        className={`min-h-9 pt-2 text-small font-semibold ${onYou ? "" : "text-instead"}`}
      >
        {error}
      </p>
    </form>
  );
}
