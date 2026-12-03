import { Gone } from "@/components/landing/Gone";

/**
 * Any URL the app does not know. It shows no market data, so it carries no CoinGecko attribution
 * (the attribution rule is for surfaces that show data).
 */
export default function NotFound(): React.JSX.Element {
  return (
    <Gone
      title="That page is gone."
      body="The link may be mistyped. Paste a wallet address on the front page to see its year."
      action="Back to your year"
    />
  );
}
