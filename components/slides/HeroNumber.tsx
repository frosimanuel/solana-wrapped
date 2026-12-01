import { cn } from "@/lib/utils";

export type Tone = "neutral" | "gain" | "loss" | "grave";

/** Hero fit rule (docs/design/slides.md section 3): 72, then 56, then 44, never smaller. */
export function heroSizeFor(value: string): 72 | 56 | 44 {
  if (value.length <= 6) return 72;
  if (value.length <= 7) return 56;
  return 44;
}

const TONE_CLASS: Readonly<Record<Tone, string>> = {
  neutral: "text-text",
  gain: "text-gain",
  loss: "text-loss",
  grave: "text-grave",
};

const SIZE_CLASS = { 72: "text-hero", 56: "text-[56px] leading-[60px]", 44: "text-xl" } as const;

export interface HeroNumberProps {
  /** Already formatted, at most 3 significant digits. */
  readonly value: string;
  /** Full sentence for screen readers. */
  readonly a11yLabel: string;
  readonly tone?: Tone;
  readonly signed?: boolean;
  readonly className?: string;
}

export function HeroNumber({ value, a11yLabel, tone = "neutral", signed = false, className }: HeroNumberProps): React.JSX.Element {
  const size = heroSizeFor(value);
  let glyph = "";
  if (signed && tone === "gain") glyph = "▲ ";
  if (signed && tone === "loss") glyph = "▼ ";
  return (
    <p className={cn("font-display font-bold tracking-tight whitespace-nowrap tabular-nums", SIZE_CLASS[size], TONE_CLASS[tone], className)}>
      <span aria-hidden="true">
        {glyph}
        {value}
      </span>
      <span className="sr-only">{a11yLabel}</span>
    </p>
  );
}
