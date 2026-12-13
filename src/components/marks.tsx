import type { CSSProperties, ReactNode } from "react";

/**
 * How a mark appears. `load` draws it once after the page opens, `read` draws it as the reader
 * scrolls to it (the parent needs the `reading` class), and leaving it out shows it finished.
 */
export type Draw =
  | { on: "load"; after: number; for?: number }
  | { on: "read"; from: number; to: number };

type MarkStyle = CSSProperties & Record<`--${string}`, string>;

function drawProps(draw: Draw | undefined) {
  if (!draw) return { className: "", style: undefined };
  const style: MarkStyle = {};
  if (draw.on === "load") {
    style["--draw-after"] = `${draw.after}ms`;
    if (draw.for) style["--draw-for"] = `${draw.for}ms`;
    return { className: "draw-on-load", style };
  }
  style["--draw-from"] = `${draw.from}%`;
  style["--draw-to"] = `${draw.to}%`;
  return { className: "draw-on-read", style };
}

/** The highlighter. Only ever used for the reader's own business. Wraps across lines. */
export function You({ children }: { children: ReactNode }) {
  return <mark className="mark-you">{children}</mark>;
}

/** The highlighter being drawn over a short phrase that stays on one line. */
export function YouDrawn({
  text,
  draw,
  display = false,
}: {
  text: string;
  draw: Draw;
  display?: boolean;
}) {
  const { className, style } = drawProps(draw);
  return (
    <mark
      data-text={text}
      className={`mark-you-drawn ${display ? "mark-you-display" : ""} ${className}`}
      style={style}
    >
      {text}
    </mark>
  );
}

/** The red pen. A business that was named in the answer and is not the reader's. */
export function Instead({ children, draw }: { children: ReactNode; draw?: Draw }) {
  const { className, style } = drawProps(draw);
  return (
    <span className={`mark-instead ${className}`} style={style}>
      {children}
    </span>
  );
}

/** The grey pencil. Something we tried to check and could not. */
export function Unchecked({ children }: { children: ReactNode }) {
  return <span className="mark-unchecked">{children}</span>;
}

/**
 * The ink bar. It covers nothing: there is no real content underneath, so nothing can leak.
 * `label` says what is locked, for screen readers.
 */
export function Locked({ label, width }: { label: string; width: string }) {
  return (
    <span className="bar-locked" style={{ width }} role="img" aria-label={label} />
  );
}
