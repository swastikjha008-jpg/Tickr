import { ImageResponse } from "next/og";

export const alt = "Tickr — Every second counts.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 80,
          background: "#0038FF",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ fontSize: 44, fontWeight: 800, color: "#CCFF00" }}>tickr.</div>
        <div
          style={{
            marginTop: 24,
            fontSize: 150,
            fontWeight: 900,
            lineHeight: 0.95,
            textShadow: "8px 8px 0 #001A99",
          }}
        >
          EVERY SECOND COUNTS.
        </div>
        <div style={{ marginTop: 36, fontSize: 36, opacity: 0.9 }}>
          One chest. One clock. One winner. Solana Devnet demo.
        </div>
      </div>
    ),
    size,
  );
}
