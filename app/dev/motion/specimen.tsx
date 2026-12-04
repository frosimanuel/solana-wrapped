"use client";

import { useState } from "react";
import { MotionObject } from "@/components/motion/MotionObject";
import { getMotionAsset, type MotionAsset } from "@/components/motion/motion-assets";
import { plateSrc } from "@/components/stage/Aura";

interface Pilot {
  readonly id: string;
  readonly headline: string;
  readonly body: string;
}

const PILOTS: readonly Pilot[] = [
  { id: "intro-gift", headline: "Your year is ready", body: "One gift, one coin, twelve months of trades." },
  { id: "graveyard-coin", headline: "Gone, but not forgotten", body: "It died on a Tuesday. Here is the stone." },
];

function standIn(id: string): MotionAsset {
  return {
    id,
    mp4: `motion/standin/placeholder-${id}.mp4`,
    webm: `motion/standin/placeholder-${id}.webm`,
    poster: `motion/standin/placeholder-${id}.webp`,
    width: 540,
    height: 960,
  };
}

/**
 * Each pilot sits in a 375x812 frame. With no real manifest entry the frame shows only the aura. `?standin=1` swaps in
 * the gitignored local stand-in clips so the component can be exercised before billing is on; it never ships.
 */
export function MotionSpecimen({ useStandIn, only }: { readonly useStandIn: boolean; readonly only: string | null }): React.JSX.Element {
  const [runKey, setRunKey] = useState(0);
  const pilots = only === null ? PILOTS : PILOTS.filter((p) => p.id === only);
  const bare = only !== null;

  return (
    <main style={{ background: "#0D0A0E", minHeight: "100vh", padding: bare ? 0 : 16, color: "#fff" }}>
      {bare ? null : (
        <button type="button" onClick={() => setRunKey((k) => k + 1)} style={{ marginBottom: 12, padding: "6px 12px", border: "1px solid #888", borderRadius: 8 }}>
          Replay
        </button>
      )}
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
        {pilots.map((pilot) => {
          const asset = useStandIn ? standIn(pilot.id) : getMotionAsset(pilot.id);
          return (
            <section
              key={`${pilot.id}-${runKey}`}
              data-testid={`pilot-${pilot.id}`}
              style={{
                position: "relative",
                width: 375,
                height: 812,
                overflow: "hidden",
                background: `#0D0A0E url(${plateSrc("ultraviolet", "portrait")}) center / cover`,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "56px 24px 64px",
                textAlign: "center",
              }}
            >
              <h2 style={{ fontSize: 30, fontWeight: 700, lineHeight: 1.1, margin: 0 }}>{pilot.headline}</h2>
              <div style={{ width: "100%", flex: 1, minHeight: 0, display: "flex", alignItems: "center" }}>
                <MotionObject asset={asset} active />
              </div>
              <p style={{ fontSize: 17, margin: 0, opacity: 0.85 }}>{pilot.body}</p>
            </section>
          );
        })}
      </div>
    </main>
  );
}
