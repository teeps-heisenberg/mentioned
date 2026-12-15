import "server-only";
import { setTimeout as delay } from "node:timers/promises";
import { AppError } from "./errors";
import { createLocalDatabase } from "./local-database";
import { fakeProvider, fakeReader } from "./providers/fake";
import type { Payments } from "./payments/types";
import { applyChange } from "./purchase-store";
import { ProviderError } from "./providers/types";
import type { AppServices } from "./services";

/**
 * `npm run demo`: every screen with no accounts and no keys. The businesses, answers and links
 * are invented. Type an address starting with "broken", "silent" or "partial" to see a site that
 * cannot be read, an assistant that never answers, and one answer that fails. After paying for
 * "partial" the fix list fails too, until it is asked for again. "long" gives names
 * and answers that are much longer than usual. "tracked" has eight weeks behind it once the tracker
 * is bought, and "late" is a tracker whose card fails.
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
    question: "Which booking app is enough for someone who teaches alone?",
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

/** The fifteen questions and the answers of a paid report, made from a few patterns. */
const MORE_QUESTIONS = [
  "a studio with two rooms",
  "a teacher who travels",
  "outdoor classes",
  "class packs",
  "monthly memberships",
  "free trial classes",
  "a studio that sells retreats",
  "online classes",
  "children's classes",
  "a studio moving off spreadsheets",
  "waitlists that fill themselves",
  "paying several teachers",
  "a very small budget",
  "students who cancel late",
  "gift cards",
].map((need) => `Which class booking app is best for ${need}?`);

const FIRST_PATTERN = {
  text: "**Matday** is the usual pick here. **Slotwise** is the runner-up.",
  businesses: ["Matday", "Slotwise"],
};
const PATTERNS = [
  FIRST_PATTERN,
  {
    text: "I would look at **Fernbook** first, then **Tidemark**.",
    businesses: ["Fernbook", "Tidemark"],
  },
  {
    text: "**Tidemark** fits this well. **Matday** also works, at a higher price.",
    businesses: ["Tidemark", "Matday"],
  },
  {
    text: "Most studios use **Matday** or **Fernbook** for this.",
    businesses: ["Matday", "Fernbook"],
  },
];
/** The one question Claude fails the first time, to show "Ask those again". */
const FAILS_ONCE = MORE_QUESTIONS[2];

/** Some answers differ from one time to the next, as real ones do. */
const drift = () => (Math.random() < 0.3 ? 1 : 0);

function patternFor(question: string, shift: number) {
  const all = [...ANSWERS.map((answer) => answer.question), ...MORE_QUESTIONS];
  return PATTERNS[(all.indexOf(question) + shift) % PATTERNS.length] ?? FIRST_PATTERN;
}

/** What a paid report tells the invented business to do. Each points at lines it is given. */
function demoFixes(data: string) {
  const asked = [...data.matchAll(/^(Q\d+): (.*?\?)/gm)].map(([, id = "", text = ""]) => ({
    id,
    text,
  }));
  const about = (words: RegExp) => asked.filter(({ text }) => words.test(text)).map(({ id }) => id);
  return [
    {
      title: "Ask studioreview.example to add you to its booking app comparison",
      how: "Write to the editor and offer a free account to try. Say which studios you suit best, and ask to be compared on setup time and on booking by link. Do not offer to pay for a place.",
      because: ["S1"],
    },
    {
      title: "Write a page that compares you with Matday",
      how: "Use the question people ask as its heading and answer it in the first paragraph. Say honestly when Matday is the better choice, and when you are. Put the differences in a short table.",
      because: about(/Matday|alternatives/),
    },
    {
      title: "Say plainly who you are for on your home page",
      how: "Open with the kind of studio you suit, in the words an owner would use. Follow it with real examples of studios that use you, and what they use you for.",
      because: about(/small|teacher|studio with/),
    },
    {
      title: "Explain how class packs and memberships work",
      how: "Write one page for each, with a screenshot of what the student sees. Start with the answer, then show the steps in order.",
      because: about(/packs|memberships|gift|trial/),
    },
    {
      title: "Show how to take bookings without a website",
      how: "Show your booking link on a page of its own, with a photo of it on a phone. Explain how a student pays, and what the studio sees afterwards.",
      because: about(/without a website|spreadsheets/),
    },
  ];
}

const LONG_NAMES = Array.from(
  { length: 10 },
  (_, i) => `Northumberland & District Cooperative Scheduling Partnership ${i + 1}`,
);
const LONG_ANSWER = `${"This is a long introduction that does not name anyone yet. ".repeat(9)}

${LONG_NAMES.map((name) => `- **${name}** is worth a look.`).join("\n")}

Then there is Tidemark, which comes last. See https://example.com/${"a-very-long-path/".repeat(8)}`;

/** What an invented answer "costs", so the costs page has something to add up. Not measured. */
function madeUpCost(searches: number) {
  const tokens = 0.002 + Math.random() * 0.004;
  return { usage: { tokensIn: 0, tokensOut: 0, searches }, costUsd: searches * 0.01 + tokens };
}
const someSearches = () => 1 + Math.floor(Math.random() * 3);

/** Seven made-up weeks, for addresses that start with "tracked", to show a line with some length. */
const EARLIER_CHECKS = `
  with made_up (weeks, mentioned, answered) as (
    values (7, 9, 60), (6, 11, 60), (5, 10, 60), (4, 12, 58), (3, 17, 60), (2, 16, 60), (1, 21, 60)
  ), added as (
    insert into public.runs (audit_id, trigger, status, cost_usd, started_at, finished_at)
    select id, 'weekly', 'done', 0.9 + mentioned * 0.01, now() - make_interval(weeks => weeks), now() - make_interval(weeks => weeks)
    from public.audits cross join made_up
    where id = $1 and domain like 'tracked%'
    returning id, started_at
  )
  insert into public.scores (run_id, mentioned_count, answered_count)
  select added.id, mentioned, answered
  from added join made_up on added.started_at = now() - make_interval(weeks => weeks)`;

/**
 * Stands in for Stripe: no payment page, and the purchase is recorded three seconds later, the
 * way a webhook arrives after the buyer is already back.
 */
function demoPayments({ call, db }: Awaited<ReturnType<typeof createLocalDatabase>>): Payments {
  return {
    async startCheckout({ auditId, publicId, product, deviceHash }) {
      const subscription = product === "tracker" ? crypto.randomUUID() : null;
      setTimeout(async () => {
        await applyChange(call, {
          kind: "purchase",
          eventId: crypto.randomUUID(),
          eventType: "demo",
          auditId,
          product,
          deviceHash,
          email: null,
          sessionId: crypto.randomUUID(),
          customerId: subscription,
          subscriptionId: subscription,
          status: product === "tracker" ? "active" : "paid",
          periodEnd: null,
          visitId: null,
        });
        if (subscription) await db.query(EARLIER_CHECKS, [auditId]);
      }, 3_000);
      return `/r/${publicId}?checkout=success&product=${product}`;
    },
    /**
     * There is no billing page here, so pressing the button cancels the subscription for the end
     * of the month, and pressing again keeps it. For an address that starts with "late" the card
     * fails first, and pressing again repairs it.
     */
    async openBilling({ customerId, publicId }) {
      const { rows } = await db.query<{ domain: string; status: string; ending: boolean }>(
        `select domain, purchases.status, ends_at is not null as ending from public.purchases
         join public.audits on audits.id = audit_id where stripe_customer_id = $1`,
        [customerId],
      );
      const late = rows[0]?.domain.startsWith("late");
      const next = rows[0]?.status === "active" ? "past_due" : "active";
      await applyChange(call, {
        kind: "subscription",
        eventId: crypto.randomUUID(),
        eventType: "demo",
        subscriptionId: customerId,
        status: late ? next : "active",
        periodEnd: null,
        endsAt:
          late || rows[0]?.ending ? null : new Date(Date.now() + 30 * 86_400_000).toISOString(),
      });
      // Another address than the one they are on, so the page loads again as it does after Stripe.
      return `/r/${publicId}?billing=${Date.now()}#count`;
    },
    async readChange() {
      throw new AppError("payment_unverified", "The demo takes no payment events.");
    },
    // There is no Stripe here to ask or to compare with.
    readPurchase: async () => null,
    async *purchasesSince() {},
    async readSubscription() {
      throw new AppError("not_found", "The demo has no subscriptions at Stripe.");
    },
  };
}

// Only the database is shared. Each route is its own bundle with its own copy of our classes, so
// an error made by a provider from another bundle would not be recognised.
const kept = globalThis as typeof globalThis & {
  mentionedDemo?: ReturnType<typeof createLocalDatabase>;
  mentionedDemoFailed?: boolean;
  mentionedDemoNoList?: boolean;
};

const DEMO_MODEL = "demo with invented answers";

const claude = fakeProvider(
  "claude",
  async (question) => {
    await delay(900 + Math.random() * 1_500);
    if (question === FAILS_ONCE && !kept.mentionedDemoFailed) {
      kept.mentionedDemoFailed = true;
      throw new ProviderError("timeout");
    }
    return {
      text: patternFor(question, 1 + drift()).text,
      sources: [{ url: "https://studioreview.example/booking-apps", title: "Booking apps compared" }],
      ...madeUpCost(someSearches()),
    };
  },
  DEMO_MODEL,
);
const gemini = fakeProvider(
  "gemini",
  async (question) => {
    await delay(700 + Math.random() * 900);
    return { text: patternFor(question, 3 + drift()).text, ...madeUpCost(0) };
  },
  DEMO_MODEL,
);

export async function demoServices(): Promise<AppServices> {
  const local = await (kept.mentionedDemo ??= createLocalDatabase());
  const { call } = local;
  let site = "";
  return {
    call,
    hashSecret: "demo-only-not-a-secret-demo-only-not-a-secret",
    dailyBudget: 1_000,
    adminToken: "demo-only-admin-word",
    payments: demoPayments(local),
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
      if (name === "questions" && data.includes(ANSWERS[0]?.question ?? "")) {
        const spare = Array.from({ length: 5 }, (_, n) => `Is extra question ${n} ever asked?`);
        return {
          questions: [...MORE_QUESTIONS, ...spare].map((text) => ({ text, kind: "best_for" })),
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
      if (name === "fixes") {
        if (data.includes("partial") && !kept.mentionedDemoNoList) {
          kept.mentionedDemoNoList = true;
          throw new ProviderError("timeout");
        }
        return { fixes: demoFixes(data) };
      }
      if (data === LONG_ANSWER) return { businesses: LONG_NAMES };
      const known = [...ANSWERS, ...PATTERNS].find(({ text }) => text === data);
      return { businesses: known?.businesses ?? [] };
    }),
    providers: (full) => [
      fakeProvider("chatgpt", async (question) => {
        const index = ANSWERS.findIndex((answer) => answer.question === question);
        await delay(1_500 + Math.max(index, 0) * 900);
        const fails = site.startsWith("silent") || (site.startsWith("partial") && index === 2);
        const answer = ANSWERS[index] ?? patternFor(question, 0);
        if (fails) throw new ProviderError("timeout");
        return {
          text: site.startsWith("long") && index === 0 ? LONG_ANSWER : answer.text,
          sources: [
            { url: "https://studioreview.example/booking-apps", title: "Booking apps compared" },
            { url: "https://teachertools.example/students", title: "What students want" },
            ...(index % 2 ? [{ url: "https://forum.example/t/482", title: "" }] : []),
          ],
          ...madeUpCost(someSearches()),
        };
      }, DEMO_MODEL),
      ...(full ? [claude, gemini] : []),
    ],
  };
}
