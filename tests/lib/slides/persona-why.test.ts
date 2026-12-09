import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { reportSchema } from "@/lib/report/types";
import { personaWhy, toSlideViewModel } from "@/lib/slides/view-model";

const IDS = [
  "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ",
  "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND",
  "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K",
  "HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS",
];
const DOUBLED = /\b(a|an) an? /i;
const BARE_MULTIPLE = /\d[\d.,]*x\b/;

describe("personaWhy", () => {
  it("swallows the article with the multiple", () => {
    for (const why of ["Why: you sold WIF 5 days before a 10x.", "Why: you sold WIF 5 days before an 11x.", "Why: you sold WIF before 10x."]) {
      const out = personaWhy(why);
      expect(out).not.toMatch(DOUBLED);
      expect(out).not.toMatch(BARE_MULTIPLE);
      expect(out).toContain("a big jump");
    }
    expect(personaWhy("Why: you sold WIF 5 days before a 10x.")).toBe("Why: you sold WIF 5 days before a big jump.");
    expect(personaWhy("Why: you sold WIF the same day as an 11x.")).toBe("Why: you sold WIF the same day as a big jump.");
  });

  it("keeps the sniper and escape-artist lines intact", () => {
    expect(personaWhy("Why: you made 12x on WIF and sold it a day after you bought it.")).toBe("Why: you caught WIF and sold it a day after you bought it.");
    expect(personaWhy("Why: you sold WIF before it fell 80%.")).toBe("Why: you sold WIF before it fell.");
  });

  it("never ships a doubled article or a bare multiple from a baked wallet", () => {
    for (const id of IDS) {
      const report = reportSchema.parse(JSON.parse(readFileSync(`fixtures/report/${id}.json`, "utf8")));
      const persona = toSlideViewModel(report).slides.find((s) => s.key === "persona");
      const why = persona !== undefined && persona.key === "persona" ? persona.data?.why : undefined;
      if (why === undefined) continue;
      expect(why).not.toMatch(DOUBLED);
      expect(why).not.toMatch(BARE_MULTIPLE);
    }
  });
});

describe("persona setup names the real window of a cut wallet (R2)", () => {
  function personaSetup(report: ReturnType<typeof reportSchema.parse>): string | undefined {
    const persona = toSlideViewModel(report).slides.find((s) => s.key === "persona");
    return persona !== undefined && persona.key === "persona" ? persona.setup : undefined;
  }
  const raw = JSON.parse(readFileSync(`fixtures/report/${IDS[0]}.json`, "utf8")) as { extras: { coverage: Record<string, unknown> } };
  it("a cut wallet is asked about the window it covers", () => {
    const cut = reportSchema.parse({ ...raw, extras: { ...raw.extras, coverage: { ...raw.extras.coverage, truncatedAt: "2026-01-04" } } });
    expect(personaSetup(cut)).toBe("So, who were you from January 1 to January 4?");
  });
  it("an uncut wallet keeps the year line", () => {
    const whole = reportSchema.parse(JSON.parse(readFileSync(`fixtures/report/${IDS[1]}.json`, "utf8")));
    expect(personaSetup(whole)).toBe("So, who were you this year?");
  });
});
