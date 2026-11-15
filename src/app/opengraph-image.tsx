import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/**
 * The picture a shared link to Cafton POS shows in chats and social posts
 * (#144). An image has no light or dark mode, so its colors are fixed: the
 * landing page's light look, with the logo tile.
 */
export const alt = "Cafton POS: run your business, not your checkout";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const logo = await readFile(join(process.cwd(), "public/cafton-logo.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background: "#ffffff",
          color: "#0a0a0a",
          // The landing page's gutter stripes, faintly.
          backgroundImage: "repeating-linear-gradient(315deg, #e5e5e5 0, #e5e5e5 1px, transparent 0, transparent 50%)",
          backgroundSize: "16px 16px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain <img> only */}
          <img src={logoSrc} width={72} height={72} alt="" style={{ borderRadius: 16 }} />
          <span style={{ fontSize: 40, fontWeight: 600 }}>Cafton POS</span>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 24,
            padding: 48,
            borderRadius: 32,
            background: "#ffffff",
            border: "1px solid #e5e5e5",
          }}
        >
          {/* One sentence a line, as the hero breaks it. */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: 76,
              fontWeight: 700,
              letterSpacing: -3,
              lineHeight: 1.05,
            }}
          >
            <span>Run your business.</span>
            <span>Not your checkout.</span>
          </div>
          <span style={{ fontSize: 30, color: "#737373" }}>Point of sale for cafés and small shops</span>
        </div>
      </div>
    ),
    size,
  );
}
