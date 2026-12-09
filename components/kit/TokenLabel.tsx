/**
 * A token label inside a style that uppercases (`.type-display-word`, `.kit-tomb-sym`, `.type-tag`). Tickers are
 * already uppercase (D-067), but two tokens with one name carry the first four characters of their mint ("T*RD EB8y",
 * lib/slides/beats/shared.ts labelTokens), and a mint is case-sensitive base58: "EB8Y" is not the same mint. The
 * suffix sits in its own `normal-case` span so it keeps its real case; the ticker keeps the style's uppercase.
 */
const MINT_SUFFIX = /^(.+) ([1-9A-HJ-NP-Za-km-z]{4})$/;

/** The ticker part and the mint suffix of a label, or no suffix when the label has none. */
export function splitMintSuffix(label: string): { readonly ticker: string; readonly suffix: string | null } {
  const match = MINT_SUFFIX.exec(label);
  if (match === null) return { ticker: label, suffix: null };
  return { ticker: match[1] ?? label, suffix: match[2] ?? null };
}

export function TokenLabel({ text }: { readonly text: string }): React.JSX.Element {
  const { ticker, suffix } = splitMintSuffix(text);
  if (suffix === null) return <>{text}</>;
  return (
    <>
      {ticker} <span className="normal-case">{suffix}</span>
    </>
  );
}
