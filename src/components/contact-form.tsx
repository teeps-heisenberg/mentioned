"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { z } from "zod";
import { postJson } from "@/lib/api-client";

const saved = z.object({ ok: z.literal(true) });
type Field = "email" | "message";

const INPUT = "block w-full bg-transparent py-2 text-lead caret-instead outline-none";

/** `report` is the report they came from, so nobody has to copy an address. */
export function ContactForm({ report }: { report: string | null }) {
  const id = useId();
  const email = useRef<HTMLInputElement>(null);
  const message = useRef<HTMLTextAreaElement>(null);
  const [error, setError] = useState<{ field: Field | null; text: string } | null>(null);
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  function fail(field: Field, text: string) {
    setError({ field, text });
    (field === "email" ? email : message).current?.focus();
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const input = {
      email: email.current?.value.trim() ?? "",
      message: message.current?.value.trim() ?? "",
    };
    if (!z.email().safeParse(input.email).success) {
      return fail("email", "Type the email address we should answer.");
    }
    if (!input.message) return fail("message", "Write your message first.");
    setError(null);
    setPending(true);
    const result = await postJson("/api/contact", { ...input, report }, saved);
    setPending(false);
    if (!result.ok) return setError({ field: null, text: result.message });
    setSentTo(input.email);
  }

  if (sentTo) {
    return (
      <div role="status">
        <p className="text-lead font-bold">We have your message.</p>
        <p className="mt-2 max-w-[36em] [overflow-wrap:anywhere]">We will answer to {sentTo}.</p>
        <button
          type="button"
          className="link mt-2 min-h-11 font-semibold"
          onClick={() => setSentTo(null)}
        >
          Write another
        </button>
      </div>
    );
  }

  const described = (field: Field) => (error?.field === field ? `${id}-error` : undefined);

  return (
    <form onSubmit={submit} noValidate className="max-w-[44rem]">
      <label htmlFor={`${id}-email`} className="block text-small font-semibold">
        Your email
      </label>
      <div className="field mt-2">
        <input
          ref={email}
          id={`${id}-email`}
          name="email"
          type="email"
          autoComplete="email"
          maxLength={254}
          aria-invalid={error?.field === "email" || undefined}
          aria-describedby={described("email")}
          className={INPUT}
        />
      </div>
      <label htmlFor={`${id}-message`} className="mt-8 block text-small font-semibold">
        Your message
      </label>
      <div className="field mt-2">
        <textarea
          ref={message}
          id={`${id}-message`}
          name="message"
          rows={5}
          maxLength={4_000}
          aria-invalid={error?.field === "message" || undefined}
          aria-describedby={described("message")}
          className={`${INPUT} resize-y leading-normal`}
        />
      </div>
      {report ? (
        <p className="mt-3 text-small text-quiet">
          We will know which report you came from. You do not have to describe it.
        </p>
      ) : null}
      <p
        id={`${id}-error`}
        role="alert"
        className="min-h-12 pt-3 text-small font-semibold text-instead"
      >
        {error?.text}
      </p>
      <button type="submit" className="button" disabled={pending} aria-busy={pending}>
        {pending ? "Sending" : "Send message"}
      </button>
    </form>
  );
}
