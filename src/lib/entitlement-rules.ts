export type Product = "report" | "tracker";

export type PurchaseFact = {
  id: string;
  product: Product;
  status: "paid" | "active" | "past_due" | "canceled";
  deviceHash: string | null;
  /** The last moment of a tracker that was cancelled. Null means it goes on. */
  endsAt: string | null;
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

/** When this viewer's tracker ends, if it was cancelled, and what is left after that. */
export function trackerEnding(
  purchases: readonly PurchaseFact[],
  viewer: Viewer,
): { at: string; keepsReport: boolean } | null {
  const own = ownAndValid(purchases, viewer);
  const trackers = own.filter(({ product }) => product === "tracker");
  const ends = trackers.flatMap(({ endsAt }) => endsAt ?? []).sort();
  const last = ends.at(-1);
  if (!last || ends.length < trackers.length) return null;
  return { at: last, keepsReport: own.some(({ product }) => product === "report") };
}

/** The purchase that opens the report for this viewer. One that never ends comes first. */
export function buyersPurchase(
  purchases: readonly PurchaseFact[],
  viewer: Viewer,
): PurchaseFact | undefined {
  const own = ownAndValid(purchases, viewer);
  return own.find(({ product }) => product === "report") ?? own[0];
}

/**
 * A subscription paid for on this device, also when its last payment is late. A private link does
 * not count: it is made to be passed on, and a billing page is not.
 */
export function ownSubscription<Purchase extends PurchaseFact>(
  purchases: readonly Purchase[],
  { deviceHash }: Pick<Viewer, "deviceHash">,
): Purchase | undefined {
  const own = purchases.filter(
    (one) => one.product === "tracker" && deviceHash !== null && one.deviceHash === deviceHash,
  );
  return (
    own.find(({ status }) => status === "active") ?? own.find(({ status }) => status === "past_due")
  );
}

function ownAndValid(purchases: readonly PurchaseFact[], viewer: Viewer): PurchaseFact[] {
  return purchases.filter(
    ({ id, deviceHash, product, status }) =>
      ((deviceHash !== null && deviceHash === viewer.deviceHash) || id === viewer.linkPurchaseId) &&
      status === (product === "tracker" ? "active" : "paid"),
  );
}
