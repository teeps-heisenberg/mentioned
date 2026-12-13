import Link from "next/link";

export default function NotFound() {
  return (
    <main>
      <h1>We could not find that page</h1>
      <p>The link may be mistyped, or the report may no longer exist.</p>
      <Link href="/">Check a website</Link>
    </main>
  );
}
