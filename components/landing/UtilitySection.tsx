import Link from "next/link";
import type { DemoPick } from "@/components/landing/demo-wallets";
import { EXAMPLE_WALLET_ADDRESS } from "@/lib/slides/demo";
import { resolveSiteUrl } from "@/lib/site-url";
import { askTile, autopsyTile, DUEL_RIVAL_ADDRESS, duelTile, receiptTile, UTILITY_HEADING } from "./utility";

const TILE_CLASS = "landing-utility-tile flex flex-col gap-1.5 border-2 border-ink px-3 py-3";

/**
 * Below the fold: what the product does after the deck, four tiles that each open a working page. The ask and duel tiles
 * open baked pages of pool wallets, so they show only while both wallets are served (D-085: no landing link starts a paid
 * job). The receipt and autopsy tiles open fixed pages and need no pool. Every figure comes from `./utility`.
 */
export function UtilitySection({ pool }: { readonly pool: readonly DemoPick[] }): React.JSX.Element {
  const served = new Set(pool.map((pick) => pick.address));
  const hasExample = served.has(EXAMPLE_WALLET_ADDRESS);
  const hasDuel = hasExample && served.has(DUEL_RIVAL_ADDRESS);
  const ask = hasExample ? askTile(resolveSiteUrl(process.env).origin) : null;
  const duel = hasDuel ? duelTile() : null;
  const receipt = receiptTile();
  const autopsy = autopsyTile();
  return (
    <section aria-labelledby="landing-utility-heading" data-slot="landing-utility" className="relative z-10 flex flex-col gap-3 pt-10 pb-8">
      <h2 id="landing-utility-heading" className="type-display-word">
        {UTILITY_HEADING}
      </h2>
      <ul className="flex flex-col gap-3">
        {ask !== null ? (
          <li>
            <Link href={ask.href} data-slot="landing-utility-ask" className={TILE_CLASS}>
              <span className="type-tag">Ask any AI about your year</span>
              <span className="type-sentence">Plug your year into Claude, ChatGPT or any MCP client.</span>
              <code data-slot="landing-utility-command" className="landing-utility-command type-footer">
                {ask.command}
              </code>
            </Link>
          </li>
        ) : null}
        {duel !== null ? (
          <li>
            <Link href={duel.href} data-slot="landing-utility-duel" className={TILE_CLASS}>
              <span className="type-tag">Duel a friend</span>
              <span className="type-sentence">
                <span data-slot="landing-utility-score" className="font-bold">
                  {duel.score}
                </span>{" "}
                {duel.labelA} vs {duel.labelB}
              </span>
              <span className="type-footer opacity-80">
                {duel.handleA} vs {duel.handleB}, round by round
              </span>
            </Link>
          </li>
        ) : null}
        {receipt !== null ? (
          <li>
            <Link href={receipt.href} data-slot="landing-utility-receipt" className={TILE_CLASS}>
              <span className="type-tag">A receipt for every number</span>
              <span className="type-sentence">
                {receipt.wallet}: <span className="font-bold">{receipt.figure}</span> {receipt.caption}
              </span>
              <span className="type-footer opacity-80 break-words">
                CoinGecko {receipt.endpoint}, {receipt.window}
              </span>
            </Link>
          </li>
        ) : null}
        {autopsy !== null ? (
          <li>
            <Link href={autopsy.href} data-slot="landing-utility-autopsy" className={TILE_CLASS}>
              <span className="type-tag">The token autopsy</span>
              <span className="type-sentence">
                <span className="font-bold">{autopsy.token}</span>: last $100 day {autopsy.lastTradingDay}, lived {autopsy.daysLived} days.
              </span>
            </Link>
          </li>
        ) : null}
      </ul>
    </section>
  );
}
