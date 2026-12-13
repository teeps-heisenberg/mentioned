import "server-only";
import { z } from "zod";
import { profileSchema, type Profile } from "@/lib/profile";
import { AppError } from "./errors";
import { fetchPage } from "./fetch-page";
import { callModel } from "./providers/call";
import type { StructuredModel } from "./providers/types";

/** For everything: both tries and any redirects. */
const SITE_TIMEOUT_MS = 12_000;
/** Less than this is an empty shell or a "please wait" page. */
const MIN_PAGE_TEXT = 30;

/** What the model fills in. Every field is always present, which strict output requires. */
const replySchema = z.object({
  about_a_business: z.boolean(),
  name: z.string(),
  what: z.string(),
  who: z.string(),
  category: z.string(),
  location: z.string(),
});

const INSTRUCTIONS = `You read about a business and say what it is, in plain English.
- about_a_business: false for an error page, a parked domain, a login wall or a "checking your browser" page.
- name: the name customers use, without "Ltd" or a slogan.
- what: what it is, as a short phrase that follows "you are", such as "a booking tool" or "a family bakery".
- who: who it is for, as a short phrase that follows "for", such as "small hotels".
- category: what a buyer would search for, such as "hotel booking software".
- location: the town or region, only if customers must be there to use it. Otherwise an empty string.
Use only what the text says. Do not praise the business.`;

type ProfileResult = { profile: Profile; costUsd: number };

export async function siteProfile(
  url: string,
  reader: StructuredModel,
  { fetchText = fetchPage }: { fetchText?: typeof fetchPage } = {},
): Promise<ProfileResult> {
  const text = await fetchText(url, { signal: AbortSignal.timeout(SITE_TIMEOUT_MS) });
  if (text.length < MIN_PAGE_TEXT) throw unreadable();
  return readProfile(`Address: ${url}\n\n${text}`, reader);
}

/** The way in for someone whose site cannot be read, or who has none. */
export async function describedProfile(
  { name, description }: { name: string; description: string },
  reader: StructuredModel,
): Promise<ProfileResult> {
  const result = await readProfile(`Name: ${name}\n\n${description}`, reader);
  return { ...result, profile: { ...result.profile, name } };
}

async function readProfile(data: string, reader: StructuredModel): Promise<ProfileResult> {
  const { data: reply, costUsd } = await callModel((options) =>
    reader.extract(
      { name: "business", instructions: INSTRUCTIONS, data, schema: replySchema },
      options,
    ),
  );
  const profile = profileSchema.safeParse({
    name: tidy(reply.name, 80),
    what: tidy(reply.what, 160),
    who: tidy(reply.who, 160),
    category: tidy(reply.category, 80),
    location: tidy(reply.location, 80) || null,
  });
  if (!reply.about_a_business || !profile.success) throw unreadable();
  return { profile: profile.data, costUsd };
}

function tidy(text: string, maxLength: number): string {
  return text.replace(/\s+/g, " ").trim().replace(/\.$/, "").slice(0, maxLength).trim();
}

function unreadable() {
  return new AppError(
    "site_unreachable",
    "We could not tell what that business does. Describe your business instead.",
  );
}
