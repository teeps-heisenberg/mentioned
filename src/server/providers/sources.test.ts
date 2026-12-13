import { describe, expect, it } from "vitest";
import { uniqueSources } from "./sources";

const urls = (...links: string[]) =>
  uniqueSources(links.map((url) => ({ url, title: "" }))).map(({ url }) => url);

describe("uniqueSources", () => {
  it("counts a page once, whatever tracking or partner code its address carries", () => {
    expect(
      urls(
        "https://kit.com/pricing?utm_source=openai",
        "https://kit.com/pricing?lmref=jp4aug",
        "https://kit.com/pricing?gspk=a2F0&ps_partner_key=a2F0",
        "https://kit.com//pricing",
      ),
    ).toEqual(["https://kit.com/pricing"]);
  });

  it("counts a document once when only the place in it differs", () => {
    expect(urls("https://a.com/guide.pdf#page=4", "https://a.com/guide.pdf#page=7")).toEqual([
      "https://a.com/guide.pdf",
    ]);
  });

  it("keeps pages apart when the address says which one it is", () => {
    const videos = ["https://www.youtube.com/watch?v=one", "https://www.youtube.com/watch?v=two"];
    expect(urls(...videos)).toEqual(videos);
  });

  it("keeps the title of the page that came first", () => {
    expect(
      uniqueSources([
        { url: "https://a.com/x?ref=1", title: "Quoted" },
        { url: "https://a.com/x", title: "" },
      ]),
    ).toEqual([{ url: "https://a.com/x", title: "Quoted" }]);
  });

  it("leaves out anything that is not a web address", () => {
    expect(urls("javascript:alert(1)", "not a link")).toEqual([]);
  });
});
