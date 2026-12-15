import Link from "next/link";

interface DiscoveryLink {
  readonly href: string;
  readonly label: string;
  readonly slot: string;
}

/**
 * The surfaces past the deck that a first-time visitor (or a judge) would not find from the form alone. Head to head is
 * not here: it has its own link in the row under the example. The receipt goes through the `/receipt` redirect: a `/w/`
 * link on the landing must be a bare pool wallet (D-085).
 */
export const DISCOVERY_LINKS: readonly DiscoveryLink[] = [
  { href: "/receipt", label: "How the numbers are made", slot: "receipt" },
  // why-page: what the product is and why it is not another Wrapped. A static page, so it starts no paid job either.
  { href: "/why", label: "Why Solwrap", slot: "why" },
];

/** The token autopsy: off the first screen, kept as small text in the landing footer. */
export const FOOTER_DISCOVERY_LINKS: readonly DiscoveryLink[] = [
  { href: "/autopsy", label: "The token autopsy", slot: "autopsy" },
];

/**
 * One quiet row under the example: not a gate, not a button. Every target is a baked page, so nothing here starts a paid
 * job. Spacing and the short-viewport rules live in landing.css (`landing-discover`).
 */
export function DiscoveryLinks(): React.JSX.Element {
  return (
    <nav aria-label="More to explore" data-slot="landing-discover" className="type-tag flex flex-wrap items-center gap-x-4 gap-y-1">
      {DISCOVERY_LINKS.map((link) => (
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
    <nav aria-label="Also on Solana Wrapped" data-slot="landing-footer-links" className="type-footer flex flex-wrap gap-x-4">
      {FOOTER_DISCOVERY_LINKS.map((link) => (
        <Link key={link.slot} href={link.href} data-slot={`landing-discover-${link.slot}`} className="landing-discover-link">
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
