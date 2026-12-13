import type { Product } from "./entitlement-rules";

/** Prices as shown. What is charged is set in Stripe, so a change here needs one there. */
export const PRICE: Record<Product, string> = { report: "$19", tracker: "$29" };
