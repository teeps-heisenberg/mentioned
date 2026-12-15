---
name: Mentioned
description: An AI answer, marked up with pens.
colors:
  ink: "#17181c"
  ink-hover: "#33363d"
  paper: "#ffffff"
  paper-sunk: "#f2f3f5"
  quiet: "#62666e"
  line: "#d8dade"
  highlighter: "#fbec1f"
  red-pen: "#cf2a1b"
  dark-paper: "#17181c"
  dark-paper-sunk: "#212329"
  dark-text: "#f1f2f3"
  dark-quiet: "#a4a8b0"
  dark-line: "#3a3d45"
  dark-red-pen: "#ff8573"
typography:
  display:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "clamp(2.625rem, 6.6vw, 5.6rem)"
    fontWeight: 800
    lineHeight: 1.04
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "clamp(1.875rem, 3.6vw, 3.25rem)"
    fontWeight: 800
    lineHeight: 1.12
    letterSpacing: "-0.025em"
  answer:
    fontFamily: "Literata, Georgia, serif"
    fontSize: "clamp(1.3125rem, 2vw, 1.75rem)"
    fontWeight: 400
    lineHeight: 1.55
  body:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
  small:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
  data:
    fontFamily: "Red Hat Mono, ui-monospace, monospace"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.6
rounded:
  bar: "1px"
  control: "2px"
components:
  button:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    padding: "12px 28px"
    height: "56px"
  button-hover:
    backgroundColor: "{colors.ink-hover}"
  mark-you:
    backgroundColor: "{colors.highlighter}"
    textColor: "{colors.ink}"
---

# Design System: Mentioned

## Overview

**Creative North Star: "The marked-up transcript"**

An AI answer is a document, and we mark it up the way a person would, with pens. The page is the
transcript: white paper, ink type, wide margins, thin rules between exchanges. The marks are the
only colour, and each one means one thing. Abdullah chose this direction on 13 Dec 2026.

There are four instruments. The highlighter is you. The red pen is a business named instead of
you. The grey pencil is something we could not check. An empty box is a question we have not asked.
Each is also a different shape (a filled stroke, a solid underline, a dashed underline, an outline),
so the page reads without colour.

**Key characteristics:**

- Type is the main visual. No illustrations, no icons as decoration, no cards.
- What fills a wide screen is the product itself: real questions, answers and names.
- Colour always carries information.
- Marks are drawn; words never move.
- The assistants' words are set in a serif, our words in a grotesque, so you always know who is speaking.

## Colors

Paper, ink and two pens.

### Primary
- **Highlighter:** your name, your website as you type it, your count when it is good news, and
  whole regions that address you. Text on it is ink in both themes.

### Secondary
- **Red pen:** the underline below a business named instead of you, and form errors. A line or
  small text, never a fill. It is lighter in the dark theme to keep its contrast.

### Neutral
- **Ink:** text and buttons. **Paper:** the ground. **Sunk paper:** one quiet region at a time.
- **Quiet:** supporting text, and the grey pencil. **Line:** rules between exchanges and table rows.

### Named Rules
**The You Rule.** If it is highlighter yellow, it is about the reader's business. Yellow is never
used to decorate, to show hover, or to sell.

**The Nothing Hidden Rule.** We never draw a cover over something, because there is nothing under
it: the server does not send paid data to a viewer who has not paid. What paying adds is shown as
empty boxes, or said in words ("Not included"). Solid bars were tried and read as something broken.

Measured contrast: every text pair is at least 5.2 to 1 in both themes.

## Typography

**Display and interface:** Schibsted Grotesk, drawn for a news publisher, calm at heavy weights.
**Answers:** Literata, drawn for long reading on screens.
**Data:** Red Hat Mono.

### Hierarchy
- **Display** (800): one per screen, plus the closing section of the landing page.
- **Title** (800, or 600 for a long statement): section headings, the count, the website field.
- **Answer** (400): what an assistant said. Also the size of a verdict, in the grotesque at 700.
- **Body** (400) and **Small** (400): everything else. Lines stay under about 70 characters.
- **Data** (400): method lines, dates, reference ids. Nothing else.

### Named Rules
**The Two Voices Rule.** Serif means an assistant said it. Grotesque means we said it. Never mix them.

**The Six Sizes Rule.** There are six sizes. A new one needs a reason written here.

## Layout

One left-aligned column, at most 96rem wide, with margins from 20 px on a phone to 64 px. Above
1600 px the root size grows slowly, up to 125%, so text and columns fill a large screen together. On wide
screens an exchange uses 12 columns: the answer takes 8 and the verdict sits in the margin beside
it, where a person would write a note. Below 1024 px the verdict moves under the answer. Sections
are separated by 96 px on phones and 128 px on wide screens.

Two things may leave the column: a sheet (sunk paper that runs to the right edge of the window) and
the name wall (which runs past both edges). Pages that are read, such as privacy, keep their title
in the left columns and the text in the right ones. Anything that stays at the top is allowed for
once, in `scroll-padding-top`, so a link or a field is never hidden under it.

## Elevation & Depth

Flat. There are no shadows. Separation comes from thin rules, space, and at most one sunk region.

## Shapes

Square, like paper and marker bars: 2 px on controls, 1 px on small boxes. The only irregular
shapes are the pen strokes, which are drawn as vectors with uneven edges and stretched to fit the
words they mark.

## Components

### Button
An ink bar with words on it, 56 px tall. Hover passes a lighter stroke across it from the left
in 260 ms. While working it stays filled and says what is happening ("Opening your report"). The
outlined one is for a second way on next to a filled one. The small one is for the header only.

### Website field
A line to fill in, not a box: large type over a 3 px rule, with a visible label. What you type is
highlighted as you type it. Focus draws a second line along the rule. An error turns the rule red
and appears right under it, above the button on a phone, in a space that is already reserved. The
other fields (describe your business, contact, the admin word) use the same line.

### Answer map
One pen mark for every answer, one row for each assistant, with the count at the end of the row: a
highlighter stroke is an answer that mentioned you, a red line named others, a grey dashed line
could not be checked, a thin empty line is still to come, and an empty box was not asked. It is the first thing under the count,
and it fills in while the answers arrive, so waiting shows the result being made. In a full report a
mark leads to its question. The counts beside it say the same in words for a screen reader.

### Contents line
In a full report only: Count, Fixes, Named, Questions, on one line that stays at the top while you
read. The section you are in has an ink line under it. A free report is short and does not get one.

### Question list
The question is the loudest thing, and the three verdicts under it are quiet unless one mentioned
you. "Nobody mentioned you" shows only the questions you are missing from. An answer opens across
the full width, because it is long and has to be read.

### Offer on a free report
The same map at its full size of 60, with the reader's own five answers drawn in and 55 empty boxes.
It says what $19 adds in the form the report has.

### Header
On every page: the name, the four parts of the landing page, "Your reports" and one button. It stays
at the top, except on a report, where the contents line has that place. Below 1024 px the links move
into a menu that opens under the header, with the word "Menu" next to the lines.

### Footer
On every page: what we do in one sentence, every link in three groups, and who we are not connected
with.

### Hero example
A real report, opened at one question, on the sheet beside the headline. It turns through five
answers once and then stops. Each of the 20 marks under it opens its answer. There is a Pause button.

### Name wall
Four rows with the names from that report, in the order they were given, marked as in any answer.
They move only while the page is scrolled. For a screen reader the sentence beside them says the same.

### Steps
Three steps joined by a pen line that is drawn as you scroll. The right side shows what each step
really made for the example.

### Questions
Plain questions that open in place. The first one is open, because it is the first doubt people have.

### Icon
A highlighter stroke with a bold M on it, the same mark as the name in the header.

### Print
A report prints as a document: light theme, marks in colour, no buttons, links or contents line, and
no question split over two pages.

### Exchange
The question in bold, the answer in serif with its marks, the verdict in the margin. Used for the
every answer in a report.

### Plans table
Rows of what you get, three columns of prices, the full report on a sheet. A pen tick means
included and the words "Not included" mean what they say. The last row has the next step for each:
start the free check, see an example, or add it from your report. Below 1024 px it becomes three
lists, with no table to scroll sideways.

### Message page
One sentence, one explanation, one button. Used for not found and for crashes.

### Motion
- Marks draw once: 700 ms for the headline, about 400 ms for a name, ease `cubic-bezier(0.16, 1, 0.3, 1)`.
- On the landing page, marks below the first screen draw as you scroll to them.
- Only the hero example moves by itself, and only once. Everything else answers the reader.
- On the report page, motion only shows something that just happened.
- With reduced motion, or in a browser without scroll animations, every mark is simply there.

### Browser surfaces
Selected text is highlighted with the highlighter. The caret is the red pen. The focus ring is a
3 px ink line, 3 px away from the control.

## Do's and Don'ts

### Do:
- **Do** say what happened: "ChatGPT did not mention you."
- **Do** use the real report for examples, say whose it is and when, and say they are not a customer.
- **Do** check a new screen at 375, 768, 1440 and 2560 px in both themes.

### Don't:
- **Don't** use yellow for anything that is not about the reader.
- **Don't** put small labels above headings, or numbers on sections.
- **Don't** put content in cards, or add shadows or gradients.
- **Don't** hide text until an animation runs.
