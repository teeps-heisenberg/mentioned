import Stripe from "stripe";
import { createStripePayments } from "./stripe";
import { TEST_SECRETS } from "./test-events";

type Session = {
  id: string;
  payment_status: string;
  customer: string | null;
  customer_details: { email: string } | null;
  payment_intent: string | null;
  subscription: string | null;
  metadata: Record<string, string>;
  created: number;
};
type Subscription = {
  status: string;
  cancel_at?: number | null;
  cancel_at_period_end?: boolean;
};

/**
 * Stands in for Stripe in tests. It keeps its own records, so a test can change what Stripe knows
 * without telling us, the way a lost event does.
 */
export function testStripe() {
  const sessions = new Map<string, Session>();
  const subscriptions = new Map<string, Subscription>();
  /** Payments that were given back in full. */
  const refunded = new Set<string>();
  const sent: { path: string; query: URLSearchParams; body: URLSearchParams }[] = [];
  const state = { isDown: false };

  const subscription = (id: string) => ({
    id,
    object: "subscription",
    items: { data: [{ current_period_end: 1_800_000_000 }] },
    ...subscriptions.get(id),
  });
  // What is not asked to be expanded comes as an id, as it does from Stripe.
  const shown = (session: Session, expand: string[]) => ({
    ...session,
    object: "checkout.session",
    payment_intent:
      session.payment_intent && expand.includes("payment_intent.latest_charge")
        ? {
            id: session.payment_intent,
            latest_charge: { id: "ch_1", refunded: refunded.has(session.payment_intent) },
          }
        : session.payment_intent,
    subscription:
      session.subscription && expand.includes("subscription")
        ? subscription(session.subscription)
        : session.subscription,
  });

  async function answer(input: string | URL | Request, init?: RequestInit) {
    const url = new URL(String(input));
    const path = url.pathname;
    sent.push({ path, query: url.searchParams, body: new URLSearchParams(String(init?.body ?? "")) });
    if (state.isDown) return Response.json({ error: { message: "down" } }, { status: 503 });

    const expand = [...url.searchParams].flatMap(([key, value]) =>
      key.startsWith("expand[") ? [value] : [],
    );
    if (path === "/v1/billing_portal/sessions") {
      return Response.json({ id: "bps_1", url: "https://billing.stripe.com/p/session/1" });
    }
    if (path === "/v1/checkout/sessions" && init?.method === "POST") {
      return Response.json({ id: "cs_new", url: "https://checkout.stripe.com/c/pay/cs_1" });
    }
    if (path === "/v1/checkout/sessions") {
      const payment = url.searchParams.get("payment_intent");
      const since = Number(url.searchParams.get("created[gte]") ?? 0);
      const found = [...sessions.values()].filter(
        (one) => (!payment || one.payment_intent === payment) && one.created >= since,
      );
      const inside = expand.map((field) => field.replace(/^data\./, ""));
      return Response.json({
        object: "list",
        url: path,
        has_more: false,
        data: found.map((one) => shown(one, inside)),
      });
    }
    const id = path.split("/").at(-1) ?? "";
    const session = sessions.get(id);
    if (session) return Response.json(shown(session, expand));
    if (subscriptions.has(id)) return Response.json(subscription(id));
    return Response.json(
      { error: { type: "invalid_request_error", code: "resource_missing", message: "No such thing" } },
      { status: 404 },
    );
  }

  const payments = createStripePayments(
    {
      ...TEST_SECRETS,
      prices: { report: "price_report", tracker: "price_tracker" },
      siteUrl: "https://mentioned.test",
    },
    Stripe.createFetchHttpClient(answer as typeof fetch),
  );

  /** A finished checkout for one of our reports. */
  function buy(auditId: string, product: "report" | "tracker", more: Partial<Session> = {}): Session {
    const number = sessions.size + 1;
    const session: Session = {
      id: `cs_${number}`,
      payment_status: "paid",
      customer: `cus_${number}`,
      customer_details: { email: "buyer@example.com" },
      payment_intent: product === "report" ? `pi_${number}` : null,
      subscription: product === "tracker" ? `sub_${number}` : null,
      metadata: { audit_id: auditId, product, device_hash: "buyer", visit_id: "visit-1" },
      created: Math.floor(Date.now() / 1_000),
      ...more,
    };
    sessions.set(session.id, session);
    if (session.subscription) subscriptions.set(session.subscription, { status: "active" });
    return session;
  }

  return { payments, sent, sessions, subscriptions, refunded, state, buy };
}
