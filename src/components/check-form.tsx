"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, type FormEvent } from "react";
import { z } from "zod";
import { trackSubmit } from "@/lib/analytics";
import { postJson } from "@/lib/api-client";
import { parseWebsite } from "@/lib/url";

const created = z.object({ publicId: z.string().min(1) });

/**
 * The one thing to do on the landing page. What you type is marked with the highlighter as you
 * type it, because it is you. On the highlighter-coloured closing section (`onYou`) the whole
 * ground is the mark already. Give it an `id` when a link elsewhere should lead to the field.
 */
export function CheckForm({ onYou = false, id: givenId }: { onYou?: boolean; id?: string }) {
  const ownId = useId();
  const id = givenId ?? ownId;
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
    trackSubmit("typed");
    const result = await postJson("/api/audits", { url }, created);
    if (!result.ok) return fail(result.message);
    router.push(`/r/${result.data.publicId}`);
  }

  const quiet = onYou ? "placeholder:text-on-you/70" : "placeholder:text-quiet";

  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor={id} className="block text-small font-semibold">
        Your website
      </label>
      <div className="grid sm:grid-cols-[1fr_auto]">
        {/* On wide screens the line runs on under the button, and the words stop before it. */}
        <div className="field min-w-0 sm:col-span-2 sm:col-start-1 sm:row-start-1">
          <div className="relative overflow-hidden text-title font-semibold sm:mr-60">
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
              className={`absolute inset-0 w-full scroll-mt-[40vh] bg-transparent px-[0.06em] tracking-[inherit] caret-instead outline-none ${
                typed ? "text-on-you" : ""
              } ${quiet}`}
            />
          </div>
        </div>
        <p
          id={`${id}-error`}
          role="alert"
          className={`min-h-6 pt-3 pb-3 text-small font-semibold sm:col-span-2 sm:min-h-12 ${onYou ? "" : "text-instead"}`}
        >
          {error}
        </p>
        <button
          type="submit"
          disabled={pending}
          aria-busy={pending}
          className="button mb-6 sm:relative sm:z-10 sm:col-start-2 sm:row-start-1 sm:mb-2.5 sm:self-end"
        >
          {pending ? "Opening your report" : "Check my website"}
        </button>
      </div>
    </form>
  );
}
