import type { Metadata, Viewport } from "next";
import { SiteFooter } from "@/components/site-footer";
import { fontVariables } from "./fonts";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

export const metadata: Metadata = {
  // Share images need a full address. Without the variable, Next.js uses the one it runs on.
  ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
  title: { default: "Mentioned: does ChatGPT recommend you?", template: "%s | Mentioned" },
  description:
    "Type your website and see whether ChatGPT recommends your business when buyers ask, who it recommends instead and which sources it used.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#17181c" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={fontVariables}>
      <body>
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
