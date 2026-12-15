import "server-only";
import Stripe from "stripe";
import { z } from "zod";
import type { Product } from "@/lib/entitlement-rules";
import { AppError } from "../errors";
import type { Payments, PurchaseNow, SubscriptionNow, SubscriptionStatus } from "./types";

type Settings = {
  secretKey: string;
  webhookSecret: string;
  prices: Record<Product, string>;
  siteUrl: string;
};

const metadataSchema = z.object({
  audit_id: z.uuid(),
  product: z.enum(["report", "tracker"]),
  device_hash: z.string().optional(),
  visit_id: z.string().optional(),
});

const subscriptionSchema = z.object({
  id: z.string(),
  status: z.string(),
  cancel_at: z.number().nullish(),
  cancel_at_period_end: z.boolean().nullish(),
  items: z.object({ data: z.array(z.object({ current_period_end: z.number().nullish() })) }),
});

/** A checkout with its payment and its subscription filled in. See `EXPAND`. */
const sessionSchema = z.object({
  id: z.string(),
  payment_status: z.string(),
  customer: z.string().nullish(),
  customer_details: z.object({ email: z.string().nullish() }).nullish(),
  payment_intent: z
    .object({ latest_charge: z.object({ refunded: z.boolean() }).nullish() })
    .nullish(),
  subscription: subscriptionSchema.nullish(),
  metadata: metadataSchema,
});
const EXPAND = ["payment_intent.latest_charge", "subscription"];
const EXPAND_LIST = EXPAND.map((field) => `data.${field}`);

/** All we need from an event is what it is about. */
const aboutSession = z.object({ id: z.string(), metadata: metadataSchema });
const aboutSubscription = z.object({ id: z.string() });
const aboutInvoice = z.object({
  parent: z.object({ subscription_details: z.object({ subscription: z.string() }) }),
});
const aboutCharge = z.object({ payment_intent: z.string() });

/** The day's limit is checked when a payment page opens, so one must not stay open for a day. */
const OPEN_FOR_SECONDS = 60 * 60;

/** `httpClient` lets a test answer in place of Stripe. */
export function createStripePayments(settings: Settings, httpClient?: Stripe.HttpClient): Payments {
  const stripe = new Stripe(settings.secretKey, {
    timeout: 10_000,
    maxNetworkRetries: 1,
    ...(httpClient ? { httpClient } : {}),
  });

  async function readPurchase(sessionId: string) {
    try {
      const session = await stripe.checkout.sessions.retrieve(sessionId, { expand: EXPAND });
      return purchaseFrom(session);
    } catch (error) {
      if (error instanceof Stripe.errors.StripeError && error.code === "resource_missing") return null;
      throw error;
    }
  }

  async function readSubscription(id: string) {
    return subscriptionFrom(subscriptionSchema.parse(await stripe.subscriptions.retrieve(id)));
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
        // Stripe fills in the last part, so the page can ask about this checkout.
        success_url: `${back}?checkout=success&product=${product}&session_id={CHECKOUT_SESSION_ID}`,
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
      const object: unknown = event.data.object;
      // Events can arrive late, twice or out of order, so an event only tells us to look again.
      // What was paid for is what Stripe says now.
      const now = await lookAgain(event.type, object);
      return now && { eventId: event.id, eventType: event.type, ...now };
    },

    readPurchase,
    readSubscription,

    async *purchasesSince(since) {
      const sessions = stripe.checkout.sessions.list({
        created: { gte: Math.floor(since.getTime() / 1_000) },
        status: "complete",
        limit: 100,
        expand: EXPAND_LIST,
      });
      for await (const session of sessions) {
        const purchase = purchaseFrom(session);
        if (purchase) yield purchase;
      }
    },
  };

  async function lookAgain(type: string, object: unknown) {
    switch (type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const about = aboutSession.safeParse(object);
        return about.success ? readPurchase(about.data.id) : null;
      }
      case "charge.refunded": {
        const about = aboutCharge.safeParse(object);
        if (!about.success) return null;
        const { data } = await stripe.checkout.sessions.list({
          payment_intent: about.data.payment_intent,
          limit: 1,
          expand: EXPAND_LIST,
        });
        return data[0] ? purchaseFrom(data[0]) : null;
      }
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
        return readSubscription(aboutSubscription.parse(object).id);
      case "invoice.paid":
      case "invoice.payment_failed": {
        const about = aboutInvoice.safeParse(object);
        if (!about.success) return null;
        return readSubscription(about.data.parent.subscription_details.subscription);
      }
      default:
        return null;
    }
  }
}

/** Null when it is not paid, or was not started by us. */
function purchaseFrom(session: unknown): PurchaseNow | null {
  const parsed = sessionSchema.safeParse(session);
  if (!parsed.success || parsed.data.payment_status === "unpaid") return null;
  const { id, customer, customer_details, payment_intent, subscription, metadata } = parsed.data;
  const bought = subscription
    ? subscriptionFrom(subscription)
    : {
        subscriptionId: null,
        // True only when all of it was given back.
        status: payment_intent?.latest_charge?.refunded ? ("canceled" as const) : ("paid" as const),
        periodEnd: null,
      };
  return {
    kind: "purchase",
    auditId: metadata.audit_id,
    product: metadata.product,
    deviceHash: metadata.device_hash ?? null,
    email: customer_details?.email ?? null,
    sessionId: id,
    customerId: customer ?? null,
    subscriptionId: bought.subscriptionId,
    status: bought.status,
    periodEnd: bought.periodEnd,
    visitId: metadata.visit_id ?? null,
  };
}

function subscriptionFrom(subscription: z.infer<typeof subscriptionSchema>): SubscriptionNow {
  const end = subscription.items.data[0]?.current_period_end ?? null;
  // Newer subscriptions get a date when they are cancelled, older ones only a yes or no.
  const last = subscription.cancel_at ?? (subscription.cancel_at_period_end ? end : null);
  return {
    kind: "subscription",
    subscriptionId: subscription.id,
    status: ourStatus(subscription.status),
    periodEnd: toIso(end),
    endsAt: toIso(last),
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
