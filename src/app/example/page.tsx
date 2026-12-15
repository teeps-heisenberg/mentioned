import type { Metadata } from "next";
import { Report } from "@/components/report/report";
import { SiteHeader } from "@/components/site-header";
import { NO_ACCESS, sampleName, sampleReport } from "@/server/sample";

export const metadata: Metadata = {
  title: "An example report",
  description: `A whole paid report, about ${sampleName}: 20 buyer questions, 60 answers from ChatGPT, Claude and Gemini, and what to fix first.`,
};

/** A real report anyone can read in full, so nobody has to guess what they would pay for. */
export default function ExamplePage() {
  return (
    <>
      <SiteHeader reading />
      <Report initial={sampleReport} access={NO_ACCESS} returned={null} product="report" />
    </>
  );
}
