import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mentioned: does ChatGPT recommend you?",
  description:
    "Type your website and see whether ChatGPT recommends your business when buyers ask, who it recommends instead and which sources it used.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
