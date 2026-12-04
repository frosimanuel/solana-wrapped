import { notFound } from "next/navigation";
import { ArtLayer } from "@/components/art";
import { ART_ASSETS, GENERATED_IDS, type ArtAsset } from "@/lib/art/manifest";

// Dev-only inventory of every art id (D-068). The one page that shows labeled placeholders: it passes
// `allowPlaceholder`, which no screen does. 404 in production, like /dev/aura.

function Row({ asset }: { asset: ArtAsset }): React.JSX.Element {
  const generated = GENERATED_IDS.has(asset.id);
  const box = Math.min(asset.width, 160);
  return (
    <li data-art-row={asset.id} style={{ display: "flex", gap: 12, alignItems: "center", padding: 8, border: "1px solid #8884" }}>
      <div
        style={{
          position: "relative",
          width: box,
          aspectRatio: `${asset.width} / ${asset.height}`,
          flex: "none",
          background: "repeating-conic-gradient(#8883 0% 25%, transparent 0% 50%) 0 0 / 16px 16px",
        }}
      >
        <ArtLayer id={asset.id} allowPlaceholder style={{ width: "100%", height: "100%", objectFit: "contain" }} />
      </div>
      <div style={{ fontFamily: "monospace", fontSize: 12, minWidth: 0 }}>
        <div style={{ fontWeight: 700 }}>{asset.id}</div>
        <div>{asset.role}</div>
        <div>
          {asset.width}x{asset.height}
        </div>
        <div>{generated ? "generated" : "placeholder"}</div>
      </div>
    </li>
  );
}

export default function ArtInventoryPage(): React.JSX.Element {
  if (process.env.NODE_ENV === "production") notFound();
  const generated = ART_ASSETS.filter((a) => GENERATED_IDS.has(a.id)).length;
  return (
    <main style={{ padding: 16, maxWidth: 1200, margin: "0 auto" }}>
      <h1 style={{ fontFamily: "monospace", fontSize: 16 }}>
        Art inventory: {generated} generated, {ART_ASSETS.length - generated} placeholder (placeholders show only on this page)
      </h1>
      <ul style={{ listStyle: "none", margin: "16px 0 0", padding: 0, display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))" }}>
        {ART_ASSETS.map((a) => (
          <Row key={a.id} asset={a} />
        ))}
      </ul>
    </main>
  );
}
