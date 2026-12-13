export type Product = "report" | "tracker";

export type PurchaseFact = {
  id: string;
  product: Product;
  status: "paid" | "active" | "past_due" | "canceled";
  deviceHash: string | null;
};

export type Viewer = {
  /** Hash of the cookie on this device, or null when there is none. */
  deviceHash: string | null;
  /** The purchase whose private link was used, already verified, or null. */
  linkPurchaseId: string | null;
};

export type Entitlement = {
  /** All 20 questions on three assistants, and the fix list. */
  report: boolean;
  /** The trend, weekly checks and "Check again now". */
  tracker: boolean;
};

/**
 * What this viewer may see of one report, given every purchase made for it. Paying opens the
 * report for the buyer, not for everyone who has the link.
 */
export function entitlementFor(purchases: readonly PurchaseFact[], viewer: Viewer): Entitlement {
  const own = ownAndValid(purchases, viewer);
  return {
    // Both products include the full report.
    report: own.length > 0,
    tracker: own.some(({ product }) => product === "tracker"),
  };
}

/** The purchase that opens the report for this viewer. One that never ends comes first. */
export function buyersPurchase(
  purchases: readonly PurchaseFact[],
  viewer: Viewer,
): PurchaseFact | undefined {
  const own = ownAndValid(purchases, viewer);
  return own.find(({ product }) => product === "report") ?? own[0];
}

function ownAndValid(purchases: readonly PurchaseFact[], viewer: Viewer): PurchaseFact[] {
  return purchases.filter(
    ({ id, deviceHash, product, status }) =>
      ((deviceHash !== null && deviceHash === viewer.deviceHash) || id === viewer.linkPurchaseId) &&
      status === (product === "tracker" ? "active" : "paid"),
  );
}
