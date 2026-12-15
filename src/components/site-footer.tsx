import Link from "next/link";
import { HELP_LINKS, LEGAL_LINKS, PRODUCT_LINKS } from "./site-links";

const COLUMNS = [
  { title: "Product", links: PRODUCT_LINKS },
  { title: "Help", links: HELP_LINKS },
  { title: "Legal", links: LEGAL_LINKS },
];

/** On every page. Their names are all over this site, so it says who we are not. */
export function SiteFooter() {
  return (
    <footer className="no-print mt-auto bg-paper-sunk">
      <div className="page grid gap-x-12 gap-y-12 py-14 lg:grid-cols-12 lg:py-20">
        <div className="lg:col-span-6">
          <p className="text-lead leading-none font-extrabold tracking-tight">
            <span className="mark-you">Mentioned</span>
          </p>
          <p className="mt-5 max-w-[26em] text-lead leading-snug font-semibold">
            See whether ChatGPT, Claude and Gemini recommend your business, and who they recommend
            instead.
          </p>
        </div>
        <nav aria-label="Footer" className="grid gap-10 sm:grid-cols-3 lg:col-span-6">
          {COLUMNS.map(({ title, links }) => (
            <div key={title}>
              <h2 className="font-bold">{title}</h2>
              <ul className="mt-2">
                {links.map(({ href, label }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="inline-flex min-h-11 items-center underline-offset-[0.3em] hover:underline sm:min-h-9"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <p className="border-t border-line pt-6 text-small text-quiet lg:col-span-12">
          ChatGPT, Claude and Gemini belong to OpenAI, Anthropic and Google. Mentioned is not
          connected with any of them.
        </p>
      </div>
    </footer>
  );
}
