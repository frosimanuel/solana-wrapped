import Link from "next/link";
import { EXAMPLE_WALLET_ADDRESS } from "@/lib/slides/demo";
import { BRAND_NAME } from "@/lib/content/brand";

interface DiscoveryLink {
  readonly href: string;
  readonly label: string;
  readonly slot: string;
}

/**
 * The surfaces past the deck that a first-time visitor (or a judge) would not find from the form alone. Head to head is
 * not here: it has its own link in the row under the example.
 *
 * Wave 4 (landing-rebrand): the product is the data, so "Export everything" leads the row. It opens the example wallet's
 * export page (lane `export`): a baked pool wallet, so nothing here starts a paid job (D-085). Like the ask tile, it
 * shows only while that wallet is served (no pool, no `/w/` link on the landing at all), and it sits after the example, so the example stays the first `/w/` link (prod honesty check 2). "Why not a Wrapped" opens the
 * brand page (lane `why-page`). Two links is all one line holds in the 375 px column; "How the numbers are made" left the
 * row for that reason and stays one scroll down as the receipt tile (`UtilitySection`), and the export page carries the
 * receipt too.
 */
export const EXPORT_EVERYTHING_HREF = `/w/${EXAMPLE_WALLET_ADDRESS}/export`;

export const DISCOVERY_LINKS: readonly DiscoveryLink[] = [
  { href: EXPORT_EVERYTHING_HREF, label: "Export everything →", slot: "export" },
  { href: "/why", label: "Why not a Wrapped →", slot: "why" },
];

/** The token autopsy: off the first screen, kept as small text in the landing footer. */
export const FOOTER_DISCOVERY_LINKS: readonly DiscoveryLink[] = [
  { href: "/autopsy", label: "The token autopsy", slot: "autopsy" },
];

/** The row's links: all of them while the example wallet is served, else only those that name no wallet. */
export function discoveryLinks(exampleServed: boolean): readonly DiscoveryLink[] {
  return DISCOVERY_LINKS.filter((link) => exampleServed || !link.href.startsWith("/w/"));
}

/**
 * One quiet row under the example: not a gate, not a button. Every target is a baked page, so nothing here starts a paid
 * job. Spacing and the short-viewport rules live in landing.css (`landing-discover`).
 */
export function DiscoveryLinks({ exampleServed }: { readonly exampleServed: boolean }): React.JSX.Element {
  return (
    <nav aria-label="More to explore" data-slot="landing-discover" className="type-tag flex flex-wrap items-center gap-x-4 gap-y-1">
      {discoveryLinks(exampleServed).map((link) => (
        <Link key={link.slot} href={link.href} data-slot={`landing-discover-${link.slot}`} className="landing-discover-link">
          {link.label}
        </Link>
      ))}
    </nav>
  );
}

/** The footer's small links (the autopsy). Same underline treatment as the discovery row, footer type. */
export function FooterDiscoveryLinks(): React.JSX.Element {
  return (
    <nav aria-label={`Also on ${BRAND_NAME}`} data-slot="landing-footer-links" className="type-footer flex flex-wrap gap-x-4">
      {FOOTER_DISCOVERY_LINKS.map((link) => (
        <Link key={link.slot} href={link.href} data-slot={`landing-discover-${link.slot}`} className="landing-discover-link">
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
