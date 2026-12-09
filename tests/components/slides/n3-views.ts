import type { FeesSlide, Hero, SolCard, SolMomentsSlide, SolYearSlide, TickerSlide } from "@/lib/slides/view-model";

/** Hand-built views for lane N3's screens, until the deck emits them from a baked report. Shapes come from the exported types. */
function common<K extends string>(key: K, setup: string, hero: Hero | null): {
  readonly key: K;
  readonly label: string;
  readonly headline: string;
  readonly subline: string;
  readonly source: string;
  readonly provenance: { readonly summary: string; readonly entries: readonly [] };
  readonly punchlines: readonly [];
  readonly emptyText: null;
  readonly setup: string;
  readonly hero: Hero | null;
  readonly thin: false;
} {
  return { key, label: key, headline: key, subline: "", source: "", provenance: { summary: "", entries: [] }, punchlines: [], emptyText: null, setup, hero, thin: false };
}

function fixed(text: string, tag: string, unit?: string): Hero {
  return { text, chars: text.length, countTo: null, format: { kind: "fixed" }, tag, ...(unit === undefined ? {} : { unit }) };
}

export const SOL_POINTS: readonly (readonly [string, number])[] = [
  ["2026-01-05", 140],
  ["2026-02-02", 128],
  ["2026-03-02", 96],
  ["2026-04-06", 110],
  ["2026-05-04", 90],
  ["2026-06-01", 101],
  ["2026-07-06", 84],
];

export const SOL_CARD: SolCard = {
  hero: "You came out $303 ahead of just holding SOL.",
  rangeLabel: "Jan 5 to Jul 6",
  yoursLabel: "Your result",
  holdLabel: "If you held SOL",
  solRange: "$140 to $84",
  solChange: "-40%",
  yours: "+$120",
  ifSol: "-$183",
  difference: "$303 ahead of holding SOL",
  differenceSigned: "+$303",
  sectionLabel: "Versus holding SOL",
  priceLine: "",
  differenceAmount: "$303",
  differenceCaption: "ahead of holding SOL",
  ahead: true,
  tie: false,
  provenanceLine: "SOL/USD daily prices from CoinGecko",
  resultLabel: "Realized profit",
  resultNote: null,
};

export function solYearView(comparison: SolCard | null = null): SolYearSlide {
  return {
    ...common("solyear", "Meanwhile, SOL.", fixed("DOWN 40%", "SOL this year")),
    data: {
      from: "Jan 5",
      to: "Jul 6",
      changeLine: "SOL fell 40%.",
      isUp: false,
      high: "$140",
      low: "$84",
      points: SOL_POINTS,
      honestyLine: "This is SOL's price, not your chart.",
      comparison,
    },
  };
}

export function solMomentsView(traded: boolean | null | undefined = undefined): SolMomentsSlide {
  const flag = traded === undefined ? {} : { traded };
  return {
    ...common("solmoments", "SOL had some days.", fixed("-17%", "SOL's worst day")),
    data: {
      worstDay: { dateLabel: "Apr 7, 2026", pct: "-17%", ...flag },
      high: { dateLabel: "Jan 5, 2026", usd: "$140", ...flag },
      low: { dateLabel: "Jul 6, 2026", usd: "$84", ...flag },
      honestyLine: "This is the market, not your trades.",
    },
  } as SolMomentsSlide;
}

export function tickerView(facts: readonly string[]): TickerSlide {
  return { ...common("ticker", "And the small print.", null), data: { facts } };
}

export function feesView(failedCount: number): FeesSlide {
  return {
    ...common("fees", "The cost of trying.", fixed(failedCount > 0 ? String(failedCount) : "$12", failedCount > 0 ? "failed attempts" : "in network fees")),
    data: { paid: "$12", failedCount, sentence: failedCount > 0 ? `${failedCount} failed attempts, $12 in fees.` : "$12 in network fees." },
  };
}
