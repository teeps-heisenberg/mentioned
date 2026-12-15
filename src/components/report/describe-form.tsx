"use client";

import { useId, useState, type FormEvent } from "react";

export type Description = { name: string; description: string };

/** Says what a business is in its owner's words: for a site we could not read, or read wrongly. */
export function DescribeForm({
  initial = { name: "", description: "" },
  action,
  onSubmit,
}: {
  initial?: Description;
  action: string;
  /** Comes back with the words to show when it did not work. */
  onSubmit: (description: Description) => Promise<string | null>;
}) {
  const id = useId();
  const [name, setName] = useState(initial.name);
  const [description, setDescription] = useState(initial.description);
  const [error, setError] = useState<{ field: "name" | "description"; text: string } | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const input = { name: name.trim(), description: description.trim() };
    if (!input.name) return setError({ field: "name", text: "Type the name customers use." });
    if (input.description.length < 10) {
      return setError({ field: "description", text: "Write a few more words, so we ask the right questions." });
    }
    setError(null);
    setPending(true);
    const problem = await onSubmit(input);
    setPending(false);
    if (problem) setError({ field: "description", text: problem });
  }

  const input =
    "block w-full bg-transparent py-2 text-lead caret-instead outline-none placeholder:text-quiet";
  const describedBy = (name: "name" | "description") =>
    error?.field === name ? `${id}-error` : undefined;

  return (
    <form onSubmit={submit} noValidate className="max-w-[40rem]">
      <label htmlFor={`${id}-name`} className="block text-small font-semibold">
        Business name
      </label>
      <div className="field mt-2">
        <input
          id={`${id}-name`}
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={80}
          autoComplete="organization"
          aria-invalid={error?.field === "name" || undefined}
          aria-describedby={describedBy("name")}
          className={input}
        />
      </div>
      <label htmlFor={`${id}-description`} className="mt-6 block text-small font-semibold">
        What you sell, and who buys it
      </label>
      <div className="field mt-2">
        <textarea
          id={`${id}-description`}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={1_000}
          rows={2}
          placeholder="A booking app for small yoga studios"
          aria-invalid={error?.field === "description" || undefined}
          aria-describedby={describedBy("description")}
          className={`${input} resize-y`}
        />
      </div>
      <p id={`${id}-error`} role="alert" className="min-h-10 pt-3 text-small font-semibold text-instead">
        {error?.text}
      </p>
      <button type="submit" className="button mt-2" disabled={pending} aria-busy={pending}>
        {pending ? "Starting" : action}
      </button>
    </form>
  );
}
