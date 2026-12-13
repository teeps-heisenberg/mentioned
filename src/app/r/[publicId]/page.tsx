import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Report } from "@/components/report/report";
import { SiteHeader } from "@/components/site-header";
import { shareWords } from "@/lib/share";
import { loadAccess, loadView } from "@/server/load-report";

type Props = {
  params: Promise<{ publicId: string }>;
  searchParams: Promise<{ checkout?: string | string[] }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const view = await loadView((await params).publicId);
  // A report is for the people who were given the link, not for search engines.
  const robots = { index: false };
  if (!view) return { title: "Report not found", robots };
  const { lead, marked, detail } = shareWords(view);
  const description = detail ?? "The questions, the answers and who was named instead.";
  return {
    title: `${view.subject} in ChatGPT's answers`,
    description,
    robots,
    openGraph: { title: [lead, marked].filter(Boolean).join(" "), description, type: "article" },
  };
}

export default async function ReportPage({ params, searchParams }: Props) {
  const { publicId } = await params;
  const view = await loadView(publicId);
  if (!view) notFound();
  const { checkout } = await searchParams;
  return (
    <>
      <SiteHeader />
      <Report
        initial={view}
        access={await loadAccess(publicId)}
        returned={checkout === "success" || checkout === "cancelled" ? checkout : null}
      />
    </>
  );
}
