import type { MetadataRoute } from "next";

const PAGES = ["", "/example", "/contact", "/privacy", "/terms"];

/** Only what is meant to be found. Reports belong to the people who have their link. */
export default function sitemap(): MetadataRoute.Sitemap {
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  return site ? PAGES.map((page) => ({ url: new URL(page || "/", site).href })) : [];
}
