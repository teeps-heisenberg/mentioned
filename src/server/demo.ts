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
 * cannot be read, an assistant that never answers, and one answer that fails.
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

async function create(): Promise<AppServices> {
  const { call } = await createLocalDatabase();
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
          text: answer.text,
          sources: [
            { url: "https://studioreview.example/booking-apps", title: "Booking apps compared" },
            { url: "https://teachertools.example/students", title: "What students want" },
            ...(index % 2 ? [{ url: "https://forum.example/t/482", title: "" }] : []),
          ],
        };
      }),
    ],
  };
}

// Kept on globalThis, because the development server loads this file again after an edit.
const kept = globalThis as typeof globalThis & { mentionedDemo?: Promise<AppServices> };

export function demoServices(): Promise<AppServices> {
  return (kept.mentionedDemo ??= create());
}
