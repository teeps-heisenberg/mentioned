import Link from "next/link";
import { MessagePage } from "@/components/message-page";
import { SiteHeader } from "@/components/site-header";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <MessagePage
        title="We could not find that page."
        action={
          <Link href="/" className="button">
            Check a website
          </Link>
        }
      >
        The link may be mistyped, or the report may no longer exist.
      </MessagePage>
    </>
  );
}
