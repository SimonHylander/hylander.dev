import "@tanstack/react-start/server-only";
import { Resvg } from "@resvg/resvg-js";
import familjenBold from "@fontsource/familjen-grotesk/files/familjen-grotesk-latin-700-normal.woff?inline";
import familjenMedium from "@fontsource/familjen-grotesk/files/familjen-grotesk-latin-500-normal.woff?inline";
import satori from "satori";
import { profile } from "@/content/profile";

export const ogImageSize = { width: 1200, height: 630 };

// Satori does not parse OKLCH. These are the sRGB values of the tokens in globals.css.
const colors = { plum: "#0f0c1d", ink: "#ede2fb", muted: "#a99fba", lilac: "#d9b5fe", line: "#3b324f" };

// Familjen Grotesk ships with the server as WOFF, which Satori reads, so rendering a card needs no network.
const medium = fontData(familjenMedium);
const bold = fontData(familjenBold);

/** Vite's `?inline` import is a base64 data URL. */
function fontData(dataUrl: string) {
  return Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64");
}

/**
 * Open Graph image in the site palette: the SH mark, a muted eyebrow, the title and a description.
 */
export async function renderOgImage({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  const host = new URL(profile.url).host;

  const svg = await satori(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background: colors.plum,
          color: colors.ink,
          fontFamily: "Familjen Grotesk",
        }}
      >
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: 32,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: colors.lilac,
            color: colors.plum,
            fontSize: 24,
            fontWeight: 700,
          }}
        >
          SH
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 28, fontWeight: 500, color: colors.muted }}>{eyebrow}</div>
          <div style={{ fontSize: 64, fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.1 }}>{title}</div>
          <div style={{ fontSize: 30, fontWeight: 500, color: colors.muted, lineHeight: 1.4 }}>{description}</div>
        </div>
        <div style={{ display: "flex", borderTop: `1px solid ${colors.line}`, paddingTop: 24, fontSize: 24, color: colors.muted }}>
          {host}
        </div>
      </div>
    ),
    {
      ...ogImageSize,
      fonts: [
        { name: "Familjen Grotesk", data: medium, weight: 500, style: "normal" },
        { name: "Familjen Grotesk", data: bold, weight: 700, style: "normal" },
      ],
    },
  );
  const png = new Resvg(svg, { fitTo: { mode: "width", value: ogImageSize.width } }).render().asPng();
  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png" },
  });
}
