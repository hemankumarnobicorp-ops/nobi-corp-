import { ImageResponse } from "next/og";
import { monogram, monogramPath, monogramViewBox } from "@/content/monogram";

export const alt = "Nobi Corporation: One stop destination for your business solutions";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OG() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "linear-gradient(160deg, #EEF0F7 0%, #EEF0F7 55%, #F4E6EA 100%)",
          padding: 72,
          justifyContent: "space-between",
          alignItems: "center",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 720 }}>
          <div style={{ fontSize: 22, letterSpacing: 8, color: "#5C6270", textTransform: "uppercase" }}>
            Nobi Corporation
          </div>
          <div
            style={{
              fontSize: 74,
              fontWeight: 800,
              lineHeight: 0.95,
              color: "#2A2D34",
              textTransform: "uppercase",
              marginTop: 28,
              letterSpacing: -2,
            }}
          >
            One stop destination for your business solutions
          </div>
          <div style={{ fontSize: 28, color: "#5C6270", marginTop: 30, fontStyle: "italic" }}>
            One line. Every solution.
          </div>
        </div>
        <svg width="260" height="364" viewBox={monogramViewBox}>
          {monogram.strokes.map((s, i) => (
            <path
              key={i}
              d={monogramPath(s)}
              fill="none"
              stroke="#2A2D34"
              strokeWidth={0.08}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
          <circle cx={monogram.dot.x} cy={-monogram.dot.y} r={monogram.dot.r} fill="#E3262E" />
        </svg>
      </div>
    ),
    size
  );
}
