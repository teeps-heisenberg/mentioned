import type { Product } from "./entitlement-rules";

/** Prices as shown. What is charged is set in Stripe, so a change here needs one there. */
export const PRICE_USD: Record<Product, number> = { report: 19, tracker: 29 };

export const PRICE: Record<Product, string> = {
  report: `$${PRICE_USD.report}`,
  tracker: `$${PRICE_USD.tracker}`,
};
