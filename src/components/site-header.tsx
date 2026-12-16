import Link from "next/link";
import { CheckLink } from "./check-link";
import { PRODUCT_LINKS } from "./site-links";
import { SiteMenu } from "./site-menu";

const LINK = "inline-flex min-h-11 items-center font-semibold whitespace-nowrap underline-offset-[0.3em] hover:underline";

/**
 * On every page. It stays at the top while you scroll, except on a report, where the list of its
 * parts takes that place (`reading`).
 */
export function SiteHeader({
  reading = false,
  again = false,
}: {
  reading?: boolean;
  /** For somebody who has just checked a website. */
  again?: boolean;
}) {
  return (
    <header className={`z-30 border-b border-line bg-paper ${reading ? "relative" : "sticky top-0"}`}>
      <div className="page flex items-center gap-x-8 py-2.5">
        <Link
          href="/"
          className="mr-auto inline-flex min-h-11 items-center text-lead leading-none font-extrabold tracking-tight"
        >
          <span className="mark-you">Mentioned</span>
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-x-6 lg:flex xl:gap-x-8">
          {PRODUCT_LINKS.map(({ href, label }) => (
            <Link key={href} href={href} className={LINK}>
              {label}
            </Link>
          ))}
        </nav>
        <nav aria-label="You" className="ml-auto hidden items-center gap-x-6 lg:flex xl:gap-x-8">
          <Link href="/reports" className={LINK}>
            Your reports
          </Link>
          <CheckLink className="button button-small">
            {again ? "Check another website" : "Check my website"}
          </CheckLink>
        </nav>
        <SiteMenu />
      </div>
    </header>
  );
}
