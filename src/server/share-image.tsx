import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 };

function readFonts() {
  return Promise.all([
    readFile(join(process.cwd(), "assets/fonts/schibsted-grotesk-latin-800-normal.woff")),
    readFile(join(process.cwd(), "assets/fonts/schibsted-grotesk-latin-500-normal.woff")),
  ]);
}

const INK = "#17181c";
const GREY = "#62666e";

/** The same stroke as `--stroke-you` in globals.css. */
const STROKE = `data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='400' height='40' viewBox='0 0 400 40' preserveAspectRatio='none'><path d='M3 5C70 2 150 4 230 2S350 3 398 1L396 37C330 39 250 36 170 38S60 37 1 39Z' fill='#fbec1f'/><path d='M1 30C90 27 190 31 290 28S370 29 397 27L396 37C330 39 250 36 170 38S60 37 1 39Z' fill='#eedb00' fill-opacity='.5'/></svg>",
)}`;

/** The image font has Latin letters only. Anything else would be fetched from another company. */
export function canDraw(text: string): boolean {
  return /^[ -~ -ÿ‘’“”]*$/.test(text);
}

function Marked({ text, size }: { text: string; size: number }) {
  return (
    <div
      style={{
        display: "flex",
        padding: `0 ${size * 0.16}px ${size * 0.06}px`,
        marginLeft: -size * 0.1,
        backgroundImage: `url("${STROKE}")`,
        backgroundSize: "100% 100%",
        backgroundRepeat: "no-repeat",
      }}
    >
      {text}
    </div>
  );
}

/** The card people see when a link is shared. Always on white: the preview sets the surroundings. */
export async function shareImage({
  lead,
  marked,
  detail,
}: {
  lead: string;
  marked: string | null;
  detail: string | null;
}) {
  const [bold, medium] = await readFonts();
  const size = lead.length > 48 ? 76 : 92;
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          padding: "64px 76px 60px",
          background: "#ffffff",
          color: INK,
          fontFamily: "Schibsted Grotesk",
          fontWeight: 800,
        }}
      >
        <div style={{ display: "flex", fontSize: 40 }}>
          <Marked text="Mentioned" size={40} />
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              fontSize: size,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
            }}
          >
            <div style={{ display: "flex" }}>{lead}</div>
            {marked ? <Marked text={marked} size={size} /> : null}
          </div>
          {detail ? (
            <div style={{ display: "flex", marginTop: 30, fontSize: 36, fontWeight: 500, color: GREY }}>
              {detail}
            </div>
          ) : null}
        </div>
      </div>
    ),
    {
      ...SHARE_IMAGE_SIZE,
      fonts: [
        { name: "Schibsted Grotesk", data: bold, weight: 800, style: "normal" },
        { name: "Schibsted Grotesk", data: medium, weight: 500, style: "normal" },
      ],
    },
  );
}
