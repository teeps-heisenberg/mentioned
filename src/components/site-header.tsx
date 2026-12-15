import Link from "next/link";

/** The one link is the next useful thing: prices for a visitor, another check for a reader. */
export function SiteHeader({ reading = false }: { reading?: boolean }) {
  return (
    <header className="page flex items-center justify-between py-4">
      <Link
        href="/"
        className="inline-flex min-h-11 items-center text-lead font-extrabold tracking-tight"
      >
        <span className="mark-you">Mentioned</span>
      </Link>
      <nav aria-label="Main">
        <Link
          href={reading ? "/" : "/#pricing"}
          className="link inline-flex min-h-11 items-center font-semibold"
        >
          {reading ? "Check another website" : "Pricing"}
        </Link>
      </nav>
    </header>
  );
}
