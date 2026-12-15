import Link from "next/link";

/** On every page. Their names are all over this site, so it says who we are not. */
export function SiteFooter() {
  return (
    <footer className="no-print mt-auto">
      <div className="page flex flex-wrap items-center justify-between gap-x-12 gap-y-2 py-8 text-small">
        <p className="max-w-[44em] text-quiet">
          Mentioned is not connected with OpenAI, Anthropic or Google.
        </p>
        <nav aria-label="Footer" className="flex gap-x-8">
          <Link href="/" className="link inline-flex min-h-11 items-center">
            Check a website
          </Link>
          <Link href="/#pricing" className="link inline-flex min-h-11 items-center">
            Pricing
          </Link>
        </nav>
      </div>
    </footer>
  );
}
