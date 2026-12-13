import { describe, expect, it, vi } from "vitest";
import { AppError } from "./errors";
import { fakeReader } from "./providers/fake";
import { describedProfile, siteProfile } from "./site-reader";

const reply = {
  about_a_business: true,
  name: "Acme Tools",
  what: "a booking tool.",
  who: "small hotels",
  category: "booking software",
  location: "",
};
const fetchText = async () => "Acme Tools. Bookings for small hotels.";

describe("siteProfile", () => {
  it("turns a page into a tidy profile", async () => {
    const result = await siteProfile("https://acme.com/", fakeReader(() => reply), { fetchText });
    expect(result.profile).toEqual({
      name: "Acme Tools",
      what: "a booking tool",
      who: "small hotels",
      category: "booking software",
      location: null,
    });
  });

  it("says the site could not be read when the page is not about a business", async () => {
    const reader = fakeReader(() => ({ ...reply, about_a_business: false }));
    await expect(siteProfile("https://acme.com/", reader, { fetchText })).rejects.toMatchObject({
      code: "site_unreachable",
    });
  });

  it("does not pay for a model call when the page has almost no words", async () => {
    const ask = vi.fn(() => reply);
    const empty = { fetchText: async () => "Loading" };
    await expect(
      siteProfile("https://acme.com/", fakeReader(ask), empty),
    ).rejects.toMatchObject({ code: "site_unreachable" });
    expect(ask).not.toHaveBeenCalled();
  });

  it("passes on the reason when the address is private", async () => {
    const blocked = new AppError("blocked_address", "No");
    const options = { fetchText: () => Promise.reject(blocked) };
    await expect(siteProfile("https://acme.com/", fakeReader(() => reply), options)).rejects.toBe(
      blocked,
    );
  });

  it("cuts a name that is far too long", async () => {
    const reader = fakeReader(() => ({ ...reply, name: "A".repeat(500) }));
    const { profile } = await siteProfile("https://acme.com/", reader, { fetchText });
    expect(profile.name).toHaveLength(80);
  });
});

describe("describedProfile", () => {
  it("keeps the name the person gave, whatever the model says", async () => {
    const reader = fakeReader(() => ({ ...reply, name: "Something else" }));
    const input = { name: "Ben's Bakery", description: "A bakery in Leeds" };
    expect((await describedProfile(input, reader)).profile.name).toBe("Ben's Bakery");
  });
});
