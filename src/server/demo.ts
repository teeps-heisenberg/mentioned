import "server-only";
import { setTimeout as delay } from "node:timers/promises";
import { AppError } from "./errors";
import { createLocalDatabase } from "./local-database";
import { fakeProvider, fakeReader } from "./providers/fake";
import { ProviderError } from "./providers/types";
import type { AppServices } from "./services";

/**
 * `npm run demo`: every screen with no accounts and no keys. The businesses, answers and links
 * are invented. Type an address starting with "broken", "silent" or "partial" to see a site that
 * cannot be read, an assistant that never answers, and one answer that fails. "long" gives names
 * and answers that are much longer than usual.
 */
const ANSWERS = [
  {
    question: "What is the best class booking app for a small yoga studio?",
    text: "For a small studio, **Matday** is the one most owners settle on, because class packs and waitlists work without much setup. ([studioreview.example](https://studioreview.example/booking-apps))\n\n- **Fernbook** costs less if you teach alone.\n- **Slotwise** is worth a look if you also rent out rooms.\n\nAll three have a free trial.",
    businesses: ["Matday", "Fernbook", "Slotwise"],
  },
  {
    question: "Which booking app is easiest for students to use on a phone?",
    text: "Students tend to find **Tidemark** the easiest, since they can book from a link without making an account. ([teachertools.example](https://teachertools.example/students))\n\n**Matday** has a good app too, but they have to install it before they can see the timetable.",
    businesses: ["Tidemark", "Matday"],
  },
  {
    question: "Is Matday or Fernbook better for someone who teaches alone?",
    text: "If you teach alone, **Fernbook** is usually enough and costs less. Choose **Matday** if you expect to hire another teacher within a year, because it handles pay and shared calendars.",
    businesses: ["Fernbook", "Matday"],
  },
  {
    question: "What are good alternatives to Matday for a new studio?",
    text: "Good alternatives to Matday are:\n\n1. **Slotwise**, if you also rent out the room\n2. **Fernbook**, for the lowest monthly price\n3. **Tidemark**, if most students book on a phone\n\nCheck that each one supports your payment provider before you move.",
    businesses: ["Slotwise", "Fernbook", "Tidemark"],
  },
  {
    question: "How can I take class bookings and payments without a website?",
    text: "You can share a booking page instead of building a site. **Slotwise** and **Matday** both give you one link that takes the booking and the payment. ([studioreview.example](https://studioreview.example/no-website))",
    businesses: ["Slotwise", "Matday"],
  },
];

const LONG_NAMES = Array.from(
  { length: 10 },
  (_, i) => `Northumberland & District Cooperative Scheduling Partnership ${i + 1}`,
);
const LONG_ANSWER = `${"This is a long introduction that does not name anyone yet. ".repeat(9)}

${LONG_NAMES.map((name) => `- **${name}** is worth a look.`).join("\n")}

Then there is Tidemark, which comes last. See https://example.com/${"a-very-long-path/".repeat(8)}`;

// Only the database is shared. Each route is its own bundle with its own copy of our classes, so
// an error made by a provider from another bundle would not be recognised.
const kept = globalThis as typeof globalThis & {
  mentionedDemo?: ReturnType<typeof createLocalDatabase>;
};

export async function demoServices(): Promise<AppServices> {
  const { call } = await (kept.mentionedDemo ??= createLocalDatabase());
  let site = "";
  return {
    call,
    hashSecret: "demo-only-not-a-secret-demo-only-not-a-secret",
    dailyBudget: 1_000,
    async fetchText(url) {
      await delay(1_200);
      site = new URL(url).hostname;
      if (site.startsWith("broken")) throw new AppError("site_unreachable", "Demo");
      return "Tidemark is a class booking app for small yoga studios.";
    },
    reader: fakeReader(async ({ name, data }) => {
      await delay(700);
      if (name === "business") {
        return {
          about_a_business: true,
          name: "Tidemark",
          what: "a class booking app",
          who: "small yoga studios",
          category: "class booking software",
          location: "",
        };
      }
      if (name === "questions") {
        const spare = ["one", "two", "three"].map((n) => `Is spare question ${n} ever asked?`);
        return {
          questions: [...ANSWERS.map(({ question }) => question), ...spare].map((text) => ({
            text,
            kind: "best_for",
          })),
        };
      }
      if (data === LONG_ANSWER) return { businesses: LONG_NAMES };
      return { businesses: ANSWERS.find(({ text }) => text === data)?.businesses ?? [] };
    }),
    providers: [
      fakeProvider("chatgpt", async (question) => {
        const index = ANSWERS.findIndex((answer) => answer.question === question);
        await delay(1_500 + index * 900);
        const fails = site.startsWith("silent") || (site.startsWith("partial") && index === 2);
        const answer = ANSWERS[index];
        if (fails || !answer) throw new ProviderError("timeout");
        return {
          text: site.startsWith("long") && index === 0 ? LONG_ANSWER : answer.text,
          sources: [
            { url: "https://studioreview.example/booking-apps", title: "Booking apps compared" },
            { url: "https://teachertools.example/students", title: "What students want" },
            ...(index % 2 ? [{ url: "https://forum.example/t/482", title: "" }] : []),
          ],
        };
      }, "demo with invented answers"),
    ],
  };
}
