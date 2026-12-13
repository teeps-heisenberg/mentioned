import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Report } from "@/components/report/report";
import { SiteHeader } from "@/components/site-header";
import { getReport } from "@/server/report-store";
import { viewReport } from "@/server/report-view";
import { appServices } from "@/server/services";
import { DEVICE_COOKIE, hashDevice } from "@/server/visitor";

type Props = { params: Promise<{ publicId: string }> };

const loadView = cache(async (publicId: string) => {
  const { call, hashSecret } = await appServices();
  const report = await getReport(call, publicId);
  if (!report) return null;
  const token = (await cookies()).get(DEVICE_COOKIE)?.value;
  return viewReport(report, hashDevice(token, hashSecret));
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const view = await loadView((await params).publicId);
  return {
    title: view ? `${view.subject} in ChatGPT's answers` : "Report not found",
    // A report is for the people who were given the link, not for search engines.
    robots: { index: false },
  };
}

export default async function ReportPage({ params }: Props) {
  const view = await loadView((await params).publicId);
  if (!view) notFound();
  return (
    <>
      <SiteHeader />
      <Report initial={view} />
    </>
  );
}
