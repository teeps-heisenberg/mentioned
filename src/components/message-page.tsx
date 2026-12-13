import type { ReactNode } from "react";

/** One message and one way forward: not found, crashed, and anything else with no content. */
export function MessagePage({
  title,
  children,
  action,
  reference,
}: {
  title: string;
  children: ReactNode;
  action: ReactNode;
  reference?: string | null;
}) {
  return (
    <main className="page flex min-h-[70dvh] flex-col items-start justify-center py-16">
      <h1 className="max-w-[16em] text-title font-extrabold">{title}</h1>
      <p className="mt-4 max-w-[34em] text-lead">{children}</p>
      <div className="mt-8">{action}</div>
      {reference ? (
        <p className="mt-8 font-mono text-data text-quiet">Reference: {reference}</p>
      ) : null}
    </main>
  );
}
