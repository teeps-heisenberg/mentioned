import { describe, expect, it } from "vitest";
import { brandKey, brandVariants } from "./brand";

describe("brandVariants", () => {
  it("drops the legal ending and adds the joined name and the domain", () => {
    expect(brandVariants("Acme Tools Ltd", "acmetools.com")).toEqual([
      "Acme Tools",
      "AcmeTools",
      "acmetools.com",
    ]);
  });

  it.each([
    ["Acme, Inc.", "Acme"],
    ["Acme GmbH", "Acme"],
    ["Acme Pty Ltd", "Acme"],
    ["The Acme Company", "The Acme Company"],
  ])("reads %s as %s", (name, expected) => {
    expect(brandVariants(name, "x.com")[0]).toBe(expected);
  });

  it("does not repeat a name that is already one word", () => {
    expect(brandVariants("Basecamp", "basecamp.com")).toEqual(["Basecamp", "basecamp.com"]);
  });

  it("does not repeat a name that is the domain", () => {
    expect(brandVariants("monday.com", "monday.com")).toEqual(["monday.com"]);
  });

  it("falls back to the domain when the name is empty or only a legal ending", () => {
    expect(brandVariants("  ", "acme.com")).toEqual(["acme.com"]);
    expect(brandVariants("Ltd", "acme.com")).toEqual(["Ltd", "acme.com"]);
  });

  it("works without a domain, for a described business", () => {
    expect(brandVariants("Acme Tools", null)).toEqual(["Acme Tools", "AcmeTools"]);
  });
});

describe("brandKey", () => {
  it("is the same for different spellings of one name", () => {
    const keys = ["Acme Tools", "AcmeTools", "acme-tools", "ACME TOOLS Ltd."].map(brandKey);
    expect(new Set(keys).size).toBe(1);
  });

  it("keeps names in other scripts apart", () => {
    expect(brandKey("Яндекс")).not.toBe(brandKey("Озон"));
    expect(brandKey("Яндекс")).not.toBe("");
  });
});
