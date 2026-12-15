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
          sources: ["review.example"],
          answers: 2,
        },
      ],
      [{ id: "a", position: 2, text: "Which is best?", answers: [] }],
    ),
  ).toBe(
    `What Tidemark should fix first

1. Compare yourself
Write a page.
Buyers ask: Which is best?

2. Get listed
Ask the editor.
Site to be on: review.example`,
  );
});
