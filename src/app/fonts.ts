import { Literata, Red_Hat_Mono, Schibsted_Grotesk } from "next/font/google";

/** Headlines and interface. Drawn for a news publisher, so it stays calm at full weight. */
const schibsted = Schibsted_Grotesk({ variable: "--font-schibsted", subsets: ["latin"] });

/** The assistants' own words. Drawn for long reading on screens. */
const literata = Literata({ variable: "--font-literata", subsets: ["latin"] });

/** Method lines, dates and reference ids only, so it is not worth preloading. */
const redHatMono = Red_Hat_Mono({
  variable: "--font-red-hat-mono",
  subsets: ["latin"],
  preload: false,
});

export const fontVariables = `${schibsted.variable} ${literata.variable} ${redHatMono.variable}`;
