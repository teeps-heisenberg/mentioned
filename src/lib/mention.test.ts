import { describe, expect, it } from "vitest";
import { brandVariants } from "./brand";
import { analyzeMentions, findMentions } from "./mention";

const acme = brandVariants("Acme Tools Ltd", "acmetools.com");

function found(text: string, variants: string[]) {
  return findMentions(text, variants).map(({ start, end }) => text.slice(start, end));
}

describe("findMentions", () => {
  it.each([
    ["Try Acme Tools for this.", "Acme Tools"],
    ["Try ACME TOOLS.", "ACME TOOLS"],
    ["acme tools is fine", "acme tools"],
    ["**Acme Tools**: good", "Acme Tools"],
    ["Acme Tools' pricing", "Acme Tools"],
    ["AcmeTools's pricing", "AcmeTools"],
    ["Acme-Tools", "Acme-Tools"],
    ["Acme\nTools", "Acme\nTools"],
    ["See [their site](https://www.acmetools.com/pricing).", "acmetools.com"],
    ["Go to acmetools.com.", "acmetools.com"],
  ])("finds the brand in %j", (text, expected) => {
    expect(found(text, acme)).toEqual([expected]);
  });

  it.each([
    ["a name inside a longer word", "Search for it", "Arc"],
    ["a name with letters after it", "Arcade games", "Arc"],
    ["an ordinary lower-case word", "It follows a linear process", "Linear"],
    ["a different domain that ends the same", "notacmetools.com", "acmetools.com"],
    ["a longer domain", "acmetools.com.au", "acmetools.com"],
    ["the second half of a hyphenated name", "T-Mobile", "Mobile"],
  ])("ignores %s", (_, text, name) => {
    expect(findMentions(text, [name])).toEqual([]);
  });

  it("ignores a name that only appears in the path of someone else's link", () => {
    expect(findMentions("See https://g2.com/products/acme-tools/reviews", acme)).toEqual([]);
    expect(findMentions("See [G2](https://g2.com/compare?with=acmetools.com)", acme)).toEqual([]);
  });

  it("accepts lower case when the brand writes itself that way", () => {
    expect(found("Many teams use monday for this", ["monday"])).toEqual(["monday"]);
  });

  it("treats & and 'and', and both apostrophes, as the same", () => {
    expect(found("Smith and Sons", ["Smith & Sons"])).toEqual(["Smith and Sons"]);
    expect(found("Ben’s Bikes", ["Ben's Bikes"])).toEqual(["Ben’s Bikes"]);
  });

  it("is not confused by characters that mean something in a pattern", () => {
    expect(found("C++ (Pro) is here", ["C++ (Pro)"])).toEqual(["C++ (Pro)"]);
  });

  it("returns every mention in order without overlaps", () => {
    const text = "Acme Tools is good. acmetools.com says AcmeTools is best.";
    expect(found(text, acme)).toEqual(["Acme Tools", "acmetools.com", "AcmeTools"]);
  });

  it("finds nothing for empty names", () => {
    expect(findMentions("anything", ["", "  "])).toEqual([]);
  });
});

describe("analyzeMentions", () => {
  it("gives the rank among the businesses named, not the place in the text", () => {
    const text =
      "There is a lot to think about before choosing. Bolt is popular, Nut is cheap and Acme Tools is simple.";
    expect(analyzeMentions(text, acme, ["Bolt", "Nut", "Acme Tools"])).toEqual({
      mentioned: true,
      position: 3,
      competitors: ["Bolt", "Nut"],
    });
  });

  it("ranks by the text even if the list came in another order", () => {
    const text = "Acme Tools first, then Nut, then Bolt.";
    expect(analyzeMentions(text, acme, ["Bolt", "Nut"])).toEqual({
      mentioned: true,
      position: 1,
      competitors: ["Nut", "Bolt"],
    });
  });

  it("says not mentioned, with the others named", () => {
    expect(analyzeMentions("Use Bolt.", acme, ["Bolt"])).toEqual({
      mentioned: false,
      position: null,
      competitors: ["Bolt"],
    });
  });

  it("drops a business that is not in the answer, because a model made it up", () => {
    expect(analyzeMentions("Use Bolt.", acme, ["Bolt", "Ghost"]).competitors).toEqual(["Bolt"]);
  });

  it("never lists the reader's own business as a competitor", () => {
    const text = "Acme Tools Pro is the plan to get. Bolt is fine too.";
    expect(analyzeMentions(text, acme, ["Acme Tools Pro", "AcmeTools", "Bolt"])).toEqual({
      mentioned: true,
      position: 1,
      competitors: ["Bolt"],
    });
  });

  it("lists a business once when it is spelled two ways", () => {
    const text = "Big Bolt is good. BigBolt also has an app.";
    expect(analyzeMentions(text, acme, ["Big Bolt", "BigBolt"]).competitors).toEqual(["Big Bolt"]);
  });

  it.each([
    ["Calendly Free", "Calendly"],
    ["Canva Pro plan", "Canva"],
    ["Zoho Bookings Free", "Zoho Bookings"],
    ["Google Workspace Individual plan", "Google Workspace"],
    // One business with an old and a new name.
    ["Kit (formerly ConvertKit)", "Kit"],
    ["Kit (ConvertKit)", "Kit"],
    ["ConvertKit (now Kit)", "Kit"],
    ["Brevo (formerly Sendinblue)", "Brevo"],
    ["(Unnamed)", "(Unnamed)"],
    // Not a plan: these are what the product is called.
    ["Final Cut Pro", "Final Cut Pro"],
    ["Free", "Free"],
  ])("lists %s as %s", (written, name) => {
    expect(analyzeMentions(`Try ${written}.`, [], [written]).competitors).toEqual([name]);
  });

  it("lists a business once when the answer names two of its plans", () => {
    const text = "Calendly Free is enough. Calendly works for teams too.";
    expect(analyzeMentions(text, [], ["Calendly Free", "Calendly"]).competitors).toEqual(["Calendly"]);
  });

  it("counts a mention even when the list of businesses is empty", () => {
    expect(analyzeMentions("Acme Tools.", acme, [])).toEqual({
      mentioned: true,
      position: 1,
      competitors: [],
    });
  });
});
