"use client";

import { useState } from "react";
import { Backdrop } from "@/components/stage/Backdrop";
import { useMotionPreference } from "@/components/stage/use-motion-preference";
import { FIELDS, UNIFIED_FIELDS, type FieldName } from "@/lib/design/fields";

const UNBOUNDED_CSS = `@font-face{font-family:"Unbounded Specimen";src:url("/fonts/Unbounded-Variable.ttf") format("truetype");font-weight:200 900;font-display:swap}`;

const numerals: Readonly<Record<string, string>> = {
  night: "14",
  ultraviolet: "$2,085",
  sun: "12",
  coral: "+340%",
  pink: "63rd",
  sky: "9",
};

export function AuraSpecimen(): React.JSX.Element {
  const motion = useMotionPreference();
  const [epoch, setEpoch] = useState(0);

  function onToggle(): void {
    motion.toggle();
    // Each Aura reads the preference once on mount, so remount the sections to apply it.
    setEpoch((n) => n + 1);
  }

  return (
    <main key={epoch}>
      <style dangerouslySetInnerHTML={{ __html: UNBOUNDED_CSS }} />
      <div className="fixed right-3 top-3 z-50 flex flex-col items-end gap-1">
        <button
          type="button"
          onClick={onToggle}
          className="rounded-full border border-[color:#F3EAD7] bg-[#0D0A0E] px-4 py-2 type-label text-[#F3EAD7]"
        >
          Motion: {motion.reduced ? "still" : "live"} (tap to switch)
        </button>
      </div>
      {UNIFIED_FIELDS.map((name: FieldName) => (
        <section
          key={name}
          data-field={name}
          className="field relative isolate flex min-h-[100svh] w-full flex-col justify-center overflow-hidden px-6 py-16"
        >
          <Backdrop field={name} />
          <div className="relative z-[1] mx-auto flex w-full max-w-[640px] flex-col gap-5">
            <p className="type-tag">{name} / {FIELDS[name].field} / accent {FIELDS[name].accent}</p>
            <p className="font-bold leading-none" style={{ color: FIELDS[name].accent, fontSize: `clamp(64px, ${Math.min(34, Math.floor(100 / (numerals[name] ?? "").length))}vw, 240px)` }}>
              {numerals[name]}
            </p>
            <h2 className="type-headline" style={{ color: "#FF7A66" }}>
              Your best trade beat your worst by a lot
            </h2>
            <p className="type-sentence" style={{ color: "var(--ink)" }}>
              You bought early and held through two long winters. Body copy stays cream on the dark base.
            </p>
            <div className="flex items-center gap-3">
              <span className="type-tag rounded-full border px-3 py-1" style={{ borderColor: "#FF7A66", color: "#FF7A66" }}>
                Top 4%
              </span>
              <button type="button" className="rounded-full bg-white px-6 py-3 type-label font-semibold text-[#0D0A0E]">
                Next
              </button>
            </div>
          </div>
        </section>
      ))}
      <section data-field="night" className="field relative isolate w-full overflow-hidden px-6 py-16">
        <Backdrop field="night" />
        <div className="relative z-[1] mx-auto grid max-w-[900px] gap-10 md:grid-cols-2">
          <div className="flex flex-col gap-3">
            <p className="type-tag">Bricolage Grotesque (current)</p>
            <p className="text-7xl font-bold leading-none" style={{ color: "#C9B8FF" }}>$65,036</p>
            <p className="text-2xl font-bold" style={{ color: "#FF7A66" }}>The graveyard</p>
            <p className="type-sentence">You bought early and held through two long winters.</p>
          </div>
          <div className="flex flex-col gap-3" style={{ fontFamily: '"Unbounded Specimen", sans-serif' }}>
            <p className="type-tag">Unbounded (candidate, specimen only)</p>
            <p className="text-6xl font-bold leading-none" style={{ color: "#C9B8FF" }}>$65,036</p>
            <p className="text-2xl font-bold" style={{ color: "#FF7A66" }}>The graveyard</p>
            <p className="type-sentence">You bought early and held through two long winters.</p>
          </div>
        </div>
      </section>
    </main>
  );
}
