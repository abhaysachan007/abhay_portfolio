import { ImageResponse } from "next/og";

export const ogSize = { width: 1200, height: 630 };

export function ogCard(kicker: string, title: string, foot: string) {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: "#0b0b0a",
        color: "#e8e1d3",
        borderLeft: "24px solid #c8892b",
      }}
    >
      <div
        style={{
          display: "flex",
          fontSize: 30,
          letterSpacing: 6,
          color: "#c8892b",
        }}
      >
        {kicker.toUpperCase()}
      </div>
      <div
        style={{
          display: "flex",
          fontSize: title.length > 40 ? 68 : 96,
          fontWeight: 800,
          lineHeight: 1.05,
          color: "#dcc58e",
        }}
      >
        {title}
      </div>
      <div style={{ display: "flex", fontSize: 30, color: "#9a9184" }}>
        {foot}
      </div>
    </div>,
    ogSize,
  );
}
