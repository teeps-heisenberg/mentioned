import type { ReactNode } from "react";
import { SiteHeader } from "./site-header";

/** A page that is read: its title stays beside the text on a wide screen. */
export function DocumentPage({
  title,
  intro,
  children,
}: {
  title: string;
  intro: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <SiteHeader />
      <main className="page grid gap-x-12 gap-y-12 py-14 lg:grid-cols-12 lg:py-24">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-28">
            <h1 className="text-title font-extrabold">{title}</h1>
            <div className="mt-5 max-w-[30em]">{intro}</div>
          </div>
        </div>
        <div className="min-w-0 lg:col-span-7">{children}</div>
      </main>
    </>
  );
}

export function Clause({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-line py-7">
      <h2 className="text-lead leading-snug font-bold">{title}</h2>
      <div className="mt-3 max-w-[42em] space-y-3">{children}</div>
    </section>
  );
}
