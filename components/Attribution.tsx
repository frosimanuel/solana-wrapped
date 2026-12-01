export const ATTRIBUTION_TEXT = "Data by CoinGecko";
export const ATTRIBUTION_URL = "https://www.coingecko.com/";

export function Attribution(): React.JSX.Element {
  return (
    <a
      href={ATTRIBUTION_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="text-xs text-muted-foreground underline-offset-4 hover:underline"
    >
      {ATTRIBUTION_TEXT}
    </a>
  );
}
