import { describe, expect, it } from "vitest";
import { entitlementFor, ownSubscription, trackerEnding, type PurchaseFact } from "./entitlement-rules";

const report: PurchaseFact = {
  id: "p-report",
  product: "report",
  status: "paid",
  deviceHash: "buyer",
  endsAt: null,
};
const tracker: PurchaseFact = {
  id: "p-tracker",
  product: "tracker",
  status: "active",
  deviceHash: "buyer",
  endsAt: null,
};

const buyer = { deviceHash: "buyer", linkPurchaseId: null };
const stranger = { deviceHash: "someone-else", linkPurchaseId: null };
const noCookie = { deviceHash: null, linkPurchaseId: null };

const nothing = { report: false, tracker: false };

describe("entitlementFor", () => {
  it("shows only the free part when nobody has paid", () => {
    expect(entitlementFor([], buyer)).toEqual(nothing);
  });

  it("shows only the free part to someone who was sent the link", () => {
    expect(entitlementFor([report, tracker], stranger)).toEqual(nothing);
    expect(entitlementFor([report, tracker], noCookie)).toEqual(nothing);
  });

  it("opens the report on the device that paid", () => {
    expect(entitlementFor([report], buyer)).toEqual({ report: true, tracker: false });
  });

  it("opens the report on any device with the buyer's private link", () => {
    const viewer = { deviceHash: "new-phone", linkPurchaseId: "p-report" };
    expect(entitlementFor([report], viewer)).toEqual({ report: true, tracker: false });
  });

  it("does not open it with a link to some other purchase", () => {
    const viewer = { deviceHash: "new-phone", linkPurchaseId: "p-unrelated" };
    expect(entitlementFor([report], viewer)).toEqual(nothing);
  });

  it("gives a tracker both the report and the tracking", () => {
    expect(entitlementFor([tracker], buyer)).toEqual({ report: true, tracker: true });
  });

  it.each(["canceled", "past_due"] as const)("closes a %s tracker", (status) => {
    expect(entitlementFor([{ ...tracker, status }], buyer)).toEqual(nothing);
  });

  it("keeps a report that was bought separately after the tracker ends", () => {
    const ended: PurchaseFact = { ...tracker, status: "canceled" };
    expect(entitlementFor([ended, report], buyer)).toEqual({ report: true, tracker: false });
  });

  it("never matches a purchase with no device to a viewer with no cookie", () => {
    expect(entitlementFor([{ ...report, deviceHash: null }], noCookie)).toEqual(nothing);
  });
});

describe("trackerEnding", () => {
  const ending: PurchaseFact = { ...tracker, endsAt: "2027-01-14T18:14:06+00:00" };

  it("says when a cancelled tracker ends, and that the report closes with it", () => {
    expect(trackerEnding([ending], buyer)).toEqual({
      at: "2027-01-14T18:14:06+00:00",
      keepsReport: false,
    });
  });

  it("knows that a report bought separately stays open", () => {
    expect(trackerEnding([ending, report], buyer)?.keepsReport).toBe(true);
    const someoneElses = { ...report, deviceHash: "someone-else" };
    expect(trackerEnding([ending, someoneElses], buyer)?.keepsReport).toBe(false);
  });

  it("says nothing while a tracker goes on, and nothing about one that is over or not theirs", () => {
    expect(trackerEnding([tracker], buyer)).toBeNull();
    expect(trackerEnding([ending, { ...tracker, id: "p-again" }], buyer)).toBeNull();
    expect(trackerEnding([{ ...ending, status: "canceled" }], buyer)).toBeNull();
    expect(trackerEnding([ending], stranger)).toBeNull();
  });
});

describe("ownSubscription", () => {
  const late: PurchaseFact = { ...tracker, id: "p-late", status: "past_due" };

  it("finds an active one first, and a late one when there is no other", () => {
    expect(ownSubscription([report, late, tracker], buyer)).toBe(tracker);
    expect(ownSubscription([report, late], buyer)).toBe(late);
  });

  it("finds none that ended, was bought once or belongs to someone else", () => {
    expect(ownSubscription([report, { ...tracker, status: "canceled" }], buyer)).toBeUndefined();
    expect(ownSubscription([tracker], stranger)).toBeUndefined();
    expect(ownSubscription([{ ...tracker, deviceHash: null }], noCookie)).toBeUndefined();
  });
});
