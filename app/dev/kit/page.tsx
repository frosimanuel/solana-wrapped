import { notFound } from "next/navigation";
import { Burst, Comet, DotGrid, ReceiptShell, RingStack, Scribble, TiltSlab, Tombstone, TradingCardShell } from "@/components/kit";
import { FIELDS, UNIFIED_FIELDS, type FieldName, type FieldSpec } from "@/lib/design/fields";

// Dev-only gallery of the Wrapped shape kit (docs/design/wrapped-direction.md section 5). 404 in production.
// Each tile sets the field variables inline from fields.ts so the page works before globals.css defines them.

function fieldVars(spec: FieldSpec): React.CSSProperties {
  return {
    "--field": spec.field,
    "--ink": spec.ink,
    "--accent": spec.accent,
    "--accent-2": spec.accent2 ?? spec.accent,
    "--on-accent": spec.onAccent ?? spec.ink,
    background: spec.field,
    color: spec.ink,
  } as React.CSSProperties;
}

const ROWS = [
  { label: "Trades", value: "212" },
  { label: "Wins", value: "97" },
  { label: "Fees", value: "1.84 SOL" },
] as const;

function Tile({ label, children, h = 220, bleed = false }: { label: string; children: React.ReactNode; h?: number; bleed?: boolean }): React.JSX.Element {
  return (
    <div style={{ position: "relative", height: h, overflow: bleed ? "hidden" : "visible", minWidth: 0 }}>
      <span style={{ position: "absolute", left: 4, top: 2, fontSize: 10, opacity: 0.6, fontFamily: "monospace" }}>{label}</span>
      <div style={{ paddingTop: 18 }}>{children}</div>
    </div>
  );
}

function Shapes({ settled }: { settled: boolean }): React.JSX.Element {
  return (
    <>
      <Tile label="Comet">
        <Comet width={300} seed={3} settled={settled} />
      </Tile>
      <Tile label="RingStack">
        <RingStack size={190} seed={4} settled={settled} />
      </Tile>
      <Tile label="Burst">
        <Burst size={190} seed={5} settled={settled} />
      </Tile>
      <Tile label="DotGrid">
        <DotGrid width={190} height={160} />
      </Tile>
      <Tile label="TiltSlab + Scribble">
        <p style={{ fontSize: 28, lineHeight: 1.5, margin: 0 }}>
          You sold <TiltSlab seed={2}>WIF</TiltSlab> early
        </p>
        <div style={{ width: 180, color: "var(--accent)" }}>
          <Scribble seed={7} settled={settled} />
        </div>
      </Tile>
      <Tile label="Tombstone">
        <Tombstone symbol="WIF" livedLabel="Lived 41 days" dateLabel="12 Mar 2026" seed={6} />
      </Tile>
      <Tile label="ReceiptShell" h={250}>
        <ReceiptShell rows={ROWS} total={{ label: "Net", value: "+4.1 SOL" }} title="In numbers" width={220} />
      </Tile>
      <Tile label="TradingCardShell" h={330}>
        <TradingCardShell
          width={220}
          seed={8}
          settled={settled}
          title="The Diamond Hand"
          emblem={<Burst size={90} seed={9} settled />}
          stats={<span className="kit-mono" style={{ fontSize: 12 }}>212 trades</span>}
        />
      </Tile>
    </>
  );
}

export default function KitPage(): React.JSX.Element {
  if (process.env.NODE_ENV === "production") notFound();
  const names: readonly FieldName[] = UNIFIED_FIELDS;

  return (
    <main style={{ margin: 0 }}>
      {names.map((name) => (
        <section key={name} style={{ ...fieldVars(FIELDS[name]), padding: "24px 16px 48px" }}>
          <h2 style={{ margin: "0 0 12px", fontFamily: "monospace", fontSize: 14 }}>{name}</h2>
          <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))" }}>
            <Shapes settled={false} />
          </div>
        </section>
      ))}

      <section style={{ ...fieldVars(FIELDS.sun), padding: "24px 16px 48px" }}>
        <h2 style={{ margin: "0 0 12px", fontFamily: "monospace", fontSize: 14 }}>bleed: cropped by the tile edge</h2>
        <div style={{ position: "relative", height: 220, overflow: "hidden", outline: "2px dashed currentColor" }}>
          <div style={{ position: "absolute", left: -90, top: -70 }}>
            <Burst size={300} seed={5} />
          </div>
          <div style={{ position: "absolute", right: -260, top: 40 }}>
            <Comet width={560} seed={3} />
          </div>
          <div style={{ position: "absolute", left: 20, bottom: -90 }}>
            <RingStack size={260} seed={4} />
          </div>
        </div>
      </section>

      <section style={{ ...fieldVars(FIELDS.night), padding: "24px 16px 48px" }}>
        <h2 style={{ margin: "0 0 12px", fontFamily: "monospace", fontSize: 14 }}>settled (no animation)</h2>
        <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))" }}>
          <Shapes settled />
        </div>
      </section>
    </main>
  );
}
