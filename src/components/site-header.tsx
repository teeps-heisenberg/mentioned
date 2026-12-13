import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="page flex items-center justify-between py-4">
      <Link
        href="/"
        className="inline-flex min-h-11 items-center text-lead font-extrabold tracking-tight"
      >
        <span className="mark-you">Mentioned</span>
      </Link>
      <nav aria-label="Main">
        <Link href="/#pricing" className="link inline-flex min-h-11 items-center font-semibold">
          Pricing
        </Link>
      </nav>
    </header>
  );
}
