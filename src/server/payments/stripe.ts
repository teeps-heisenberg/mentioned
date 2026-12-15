import "server-only";
import Stripe from "stripe";
import { z } from "zod";
import type { Product } from "@/lib/entitlement-rules";
import { AppError } from "../errors";
import type { PaymentChange, Payments, SubscriptionStatus } from "./types";

type Settings = {
  secretKey: string;
  webhookSecret: string;
  prices: Record<Product, string>;
  siteUrl: string;
};

const sessionSchema = z.object({
  id: z.string(),
  payment_status: z.string(),
  customer: z.string().nullish(),
  customer_details: z.object({ email: z.string().nullish() }).nullish(),
  subscription: z.string().nullish(),
  metadata: z.object({
    audit_id: z.uuid(),
    product: z.enum(["report", "tracker"]),
    device_hash: z.string().optional(),
    visit_id: z.string().optional(),
  }),
});

const subscriptionSchema = z.object({ id: z.string() });

const invoiceSchema = z.object({
  parent: z.object({ subscription_details: z.object({ subscription: z.string() }) }),
});

/** The day's limit is checked when a payment page opens, so one must not stay open for a day. */
const OPEN_FOR_SECONDS = 60 * 60;

/** `httpClient` lets a test answer in place of Stripe. */
export function createStripePayments(settings: Settings, httpClient?: Stripe.HttpClient): Payments {
  const stripe = new Stripe(settings.secretKey, {
    timeout: 10_000,
    maxNetworkRetries: 1,
    ...(httpClient ? { httpClient } : {}),
  });

  /**
   * Events can arrive late, twice or out of order, so an event only says that something changed.
   * What the subscription is now comes from Stripe itself.
   */
  async function subscriptionNow(id: string) {
    const subscription = await stripe.subscriptions.retrieve(id);
    const end = subscription.items.data[0]?.current_period_end ?? null;
    // Newer subscriptions get a date when they are cancelled, older ones only a yes or no.
    const last = subscription.cancel_at ?? (subscription.cancel_at_period_end ? end : null);
    return {
      subscriptionId: id,
      status: ourStatus(subscription.status),
      periodEnd: toIso(end),
      endsAt: toIso(last),
    };
  }

  return {
    async startCheckout({ auditId, publicId, product, deviceHash, visitId }) {
      const back = `${settings.siteUrl}/r/${publicId}`;
      const session = await stripe.checkout.sessions.create({
        mode: product === "tracker" ? "subscription" : "payment",
        line_items: [{ price: settings.prices[product], quantity: 1 }],
        client_reference_id: auditId,
        expires_at: Math.floor(Date.now() / 1_000) + OPEN_FOR_SECONDS,
        metadata: {
          audit_id: auditId,
          product,
          device_hash: deviceHash,
          ...(visitId ? { visit_id: visitId } : {}),
        },
        success_url: `${back}?checkout=success&product=${product}`,
        cancel_url: `${back}?checkout=cancelled&product=${product}`,
      });
      if (!session.url) throw new Error("Stripe made a checkout without an address");
      return session.url;
    },

    async openBilling({ customerId, publicId }) {
      // The address works for a short time only, so it is made when someone asks for it.
      const session = await stripe.billingPortal.sessions.create({
        customer: customerId,
        // What they changed there shows in the tracker section.
        return_url: `${settings.siteUrl}/r/${publicId}#count`,
      });
      return session.url;
    },

    async readChange(body, signature) {
      const event = verify(stripe, body, signature, settings.webhookSecret);
      const from = { eventId: event.id, eventType: event.type };
      const object: unknown = event.data.object;

      switch (event.type) {
        case "checkout.session.completed":
        case "checkout.session.async_payment_succeeded": {
          const parsed = sessionSchema.safeParse(object);
          if (!parsed.success || parsed.data.payment_status === "unpaid") return null;
          const session = parsed.data;
          const { audit_id, product, device_hash, visit_id } = session.metadata;
          const bought: Pick<PaymentChange, "periodEnd"> & {
            status: "paid" | SubscriptionStatus;
            subscriptionId: string | null;
          } = session.subscription
            ? await subscriptionNow(session.subscription)
            : { subscriptionId: null, status: "paid", periodEnd: null };
          return {
            kind: "purchase",
            ...from,
            ...bought,
            auditId: audit_id,
            product,
            deviceHash: device_hash ?? null,
            email: session.customer_details?.email ?? null,
            sessionId: session.id,
            customerId: session.customer ?? null,
            visitId: visit_id ?? null,
          };
        }
        case "customer.subscription.updated":
        case "customer.subscription.deleted": {
          const { id } = subscriptionSchema.parse(object);
          return { kind: "subscription", ...from, ...(await subscriptionNow(id)) };
        }
        case "invoice.paid":
        case "invoice.payment_failed": {
          const invoice = invoiceSchema.safeParse(object);
          if (!invoice.success) return null;
          const { subscription } = invoice.data.parent.subscription_details;
          return { kind: "subscription", ...from, ...(await subscriptionNow(subscription)) };
        }
        default:
          return null;
      }
    },
  };
}

function verify(stripe: Stripe, body: string, signature: string | null, secret: string) {
  try {
    return stripe.webhooks.constructEvent(body, signature ?? "", secret);
  } catch (cause) {
    throw new AppError("payment_unverified", "The signature does not match.", { cause });
  }
}

const toIso = (seconds: number | null) =>
  seconds === null ? null : new Date(seconds * 1_000).toISOString();

/** Anything that is not paid up or briefly late gives no access. */
function ourStatus(status: string): SubscriptionStatus {
  if (status === "active" || status === "trialing") return "active";
  return status === "past_due" ? "past_due" : "canceled";
}
