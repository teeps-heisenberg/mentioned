import { describe, expect, it } from "vitest";
import { listPageOn, looksLikeList } from "./list-pages";

const ASKED = "What is the best newsletter tool, and are there good Mailchimp alternatives?";

describe("looksLikeList", () => {
  it.each([
    ["https://creativebloq.com/buying-guides/10-top-email-newsletter-tools-to-build-your-list", ""],
    ["https://zapier.com/blog/best-email-newsletter-software/", ""],
    ["https://tools.com/mailchimp-alternatives/", ""],
    ["https://tools.com/p/482", "Newsletter tools compared"],
  ])("says yes to %s %s", (url, title) => {
    expect(looksLikeList({ url, title }, ASKED)).toBe(true);
  });

  it.each([
    ["a review of one product", "https://techradar.com/reviews/convertkit", "ConvertKit review"],
    ["two products against each other", "https://tools.com/kit-vs-ghost", "Kit vs Ghost compared"],
    ["advice", "https://tools.com/email-best-practices", "Best practices for email"],
    ["a price page", "https://substack.com/pricing", ""],
    ["a name that has the word in it", "https://bestbuy.com/stores", ""],
    ["a forum, which has no editor to ask", "https://www.reddit.com/r/x/best_newsletter_tools/", ""],
    ["an encyclopedia", "https://en.wikipedia.org/wiki/Comparison_of_tools", ""],
    ["a list of something else", "https://guides.com/buying-guide/the-best-free-blogging-sites", ""],
    ["a list that only shares plain words", "https://guides.com/what-are-the-best-cars", "Good and best"],
    ["something that is not a link", "best tools", "Best tools"],
  ])("says no to %s", (_name, url, title) => {
    expect(looksLikeList({ url, title }, ASKED)).toBe(false);
  });
});

describe("listPageOn", () => {
  const text = "Which CRM is best?";
  const answer = (mentioned: boolean, ...urls: string[]) => ({
    mentioned,
    competitors: ["Bolt"],
    sources: urls.map((url) => ({ url, title: "" })),
  });

  it("gives the list that most of the lost answers found on that site", () => {
    const questions = [
      { text, answers: [answer(false, "https://a.com/best-crm", "https://b.com/best-crm")] },
      { text, answers: [answer(false, "https://www.a.com/crm-compared")] },
      { text, answers: [answer(false, "https://www.a.com/crm-compared")] },
      { text, answers: [answer(true, "https://a.com/top-5-crm", "https://a.com/top-5-crm")] },
    ];
    expect(listPageOn("a.com", questions)).toBe("https://www.a.com/crm-compared");
    expect(listPageOn("c.com", questions)).toBeNull();
  });

  it("gives none on the site of a business that was named instead", () => {
    const questions = [{ text, answers: [answer(false, "https://blog.bolt.com/best-crm")] }];
    expect(listPageOn("blog.bolt.com", questions)).toBeNull();
  });
});
