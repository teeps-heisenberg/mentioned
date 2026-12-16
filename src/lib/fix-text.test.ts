import { expect, it } from "vitest";
import { fixesAsText } from "./fix-text";

it("writes the list so it can be pasted into a message", () => {
  expect(
    fixesAsText(
      "Tidemark",
      [
        { title: "Compare yourself", how: "Write a page.", questions: [2], sources: [], answers: 3 },
        {
          title: "Get listed",
          how: "Ask the editor.",
          questions: [],
          sources: ["review.example", "other.example"],
          answers: 2,
        },
      ],
      [
        {
          id: "a",
          position: 2,
          text: "Which app is best?",
          answers: [
            {
              model: "chatgpt",
              modelId: "x",
              status: "ok",
              text: "",
              mentioned: false,
              position: null,
              competitors: [],
              sources: [{ url: "https://review.example/best-apps", title: "" }],
            },
          ],
        },
      ],
    ),
  ).toBe(
    `What Tidemark should fix first

1. Compare yourself
Write a page.
Buyers ask: Which app is best?

2. Get listed
Ask the editor.
List to be on: https://review.example/best-apps
Site they looked at: other.example`,
  );
});
