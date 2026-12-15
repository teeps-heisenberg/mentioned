"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition, type FormEvent } from "react";
import { z } from "zod";
import { postJson } from "@/lib/api-client";

const signedIn = z.object({ ok: z.literal(true) });

export function SignIn() {
  const id = useId();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [opening, startOpening] = useTransition();
  const pending = sending || opening;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSending(true);
    const token = input.current?.value ?? "";
    const result = await postJson("/api/admin/session", { token }, signedIn);
    setSending(false);
    if (result.ok) return startOpening(() => router.refresh());
    setError(result.message);
    input.current?.select();
  }

  return (
    <form onSubmit={submit} className="mt-8 max-w-md">
      <label htmlFor={id} className="block text-small font-semibold">
        Admin word
      </label>
      <div className="field mt-1">
        <input
          ref={input}
          id={id}
          type="password"
          autoComplete="current-password"
          required
          maxLength={500}
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-error`}
          className="block w-full bg-transparent py-3 text-lead caret-instead outline-none"
        />
      </div>
      <p
        id={`${id}-error`}
        role="alert"
        className="min-h-10 pt-3 pb-3 text-small font-semibold text-instead"
      >
        {error}
      </p>
      <button type="submit" disabled={pending} aria-busy={pending} className="button">
        {pending ? "Opening the costs" : "Open the costs"}
      </button>
    </form>
  );
}

export function SignOut() {
  const router = useRouter();
  const [failed, setFailed] = useState(false);

  async function signOut() {
    const response = await fetch("/api/admin/session", { method: "DELETE" }).catch(() => null);
    setFailed(!response?.ok);
    if (response?.ok) router.refresh();
  }

  return (
    <p className="text-small">
      <button
        type="button"
        onClick={signOut}
        className="link inline-flex min-h-11 items-center font-semibold"
      >
        Sign out
      </button>
      <span role="status" className="ml-3">
        {failed ? "That did not work. Please try again." : null}
      </span>
    </p>
  );
}
