/**
 * Dev-only sample views for the four screens no baked deck reaches (longhold, fees, solmoments, survivors), so screen
 * lanes can shoot them at /dev/screens. Built with the exported view types. Imported only from app/dev and tests
 * (tests/lib/slides/dev-samples.test.ts enforces it). Not wallet data: the page labels it "SAMPLE DATA, dev only".
 */
import demoExtras from "@/fixtures/report/demo-extras.json";
import { reportExtrasSchema, type ReportExtras } from "@/lib/report/extras-schema";
import type { FeesSlide, Hero, LongHoldSlide, NewSlideKey, SlideView, SolMomentsSlide, SurvivorsSlide } from "@/lib/slides/view-model";

export const SAMPLE_KEYS = ["longhold", "fees", "solmoments", "survivors"] as const;
export type SampleKey = (typeof SAMPLE_KEYS)[number] & NewSlideKey;

function fixed(text: string, tag: string): Hero {
  return { text, chars: text.length, countTo: null, format: { kind: "fixed" }, tag };
}

function counted(text: string, countTo: number, format: Hero["format"], tag: string): Hero {
  return { text, chars: text.length, countTo, format, tag };
}

function base<K extends SampleKey>(key: K, label: string, setup: string, hero: Hero, source: string): {
  readonly key: K;
  readonly label: string;
  readonly headline: string;
  readonly subline: string;
  readonly source: string;
  readonly provenance: { readonly summary: string; readonly entries: readonly [] };
  readonly punchlines: readonly [];
  readonly emptyText: null;
  readonly setup: string;
  readonly hero: Hero;
  readonly thin: false;
} {
  return { key, label, headline: label, subline: "", source, provenance: { summary: "Sample data for layout checks.", entries: [] }, punchlines: [], emptyText: null, setup, hero, thin: false };
}

export const LONGHOLD_SAMPLE: LongHoldSlide = {
  ...base("longhold", "Longest hold", "You held on.", fixed("47 DAYS", "your longest hold"), "Helius transaction history, Jan 1 to Dec 1"),
  data: {
    token: { symbol: "BONK" },
    days: 47,
    from: "2026-03-04",
    to: "2026-04-20",
    medianDays: 3,
    sentence: "You held BONK for 47 days, from your first buy on Mar 4, 2026 to your last sale on Apr 20, 2026.",
  },
};

export const FEES_SAMPLE: FeesSlide = {
  ...base("fees", "Fees", "The cost of trying.", counted("13", 13, { kind: "count" }, "failed attempts"), "Helius transaction history, Jan 1 to Dec 1"),
  data: { paid: "$4.16", failedCount: 13, sentence: "13 failed attempts, $4.16 in fees." },
};

export const SOLMOMENTS_SAMPLE: SolMomentsSlide = {
  ...base("solmoments", "SOL's big days", "SOL had some days.", fixed("-17%", "SOL's worst day, not your chart"), "CoinGecko market chart, Jan 1 to Dec 1"),
  data: {
    worstDay: { dateLabel: "Apr 7, 2026", pct: "-17%", traded: true },
    honestyLine: "This is SOL's price, not your chart.",
  },
};

export const SURVIVORS_SAMPLE: SurvivorsSlide = {
  ...base("survivors", "Survivors", "STILL STANDING.", fixed("ALL 5", "tokens still trading"), "CoinGecko onchain token data, checked Dec 1"),
  data: {
    tokens: [{ symbol: "BONK" }, { symbol: "JUP" }, { symbol: "WIF" }, { symbol: "PYTH" }, { symbol: "JTO" }],
    count: 5,
    sentence: "All 5 tokens we checked are still trading.",
  },
};

export function sampleFor(key: string): SlideView | null {
  switch (key) {
    case "longhold":
      return LONGHOLD_SAMPLE;
    case "fees":
      return FEES_SAMPLE;
    case "solmoments":
      return SOLMOMENTS_SAMPLE;
    case "survivors":
      return SURVIVORS_SAMPLE;
    default:
      return null;
  }
}

/**
 * SYNTHETIC collector wallet for capturing the NFT screen (/dev/nfts): the demo extras plus a made-up `nfts` block. Not wallet
 * data, never baked, never shown to judges as a result. The collection id is the literal "SYNTHETIC".
 */
export function syntheticNftCollectorExtras(): ReportExtras {
  return reportExtrasSchema.parse({
    ...demoExtras,
    nfts: {
      count: 42,
      compressed: 30,
      topCollection: { id: "SYNTHETIC", name: "Mad Lads", count: 17 },
      collections: 6,
      largestCollection: 17,
      asOf: "2026-12-14T12:00:00.000Z",
    },
  });
}
