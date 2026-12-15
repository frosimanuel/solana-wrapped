import Link from "next/link";

/**
 * The surfaces past the deck that a first-time visitor (or a judge) would not find from the form alone. Head to head is
 * not repeated here: it already has its own chip right above this row (DemoChips). The receipt goes through the `/receipt`
 * redirect: a `/w/` link on the landing must be a bare pool wallet (D-085).
 */
export const DISCOVERY_LINKS: readonly { readonly href: string; readonly label: string; readonly slot: string }[] = [
  { href: "/receipt", label: "A full receipt", slot: "receipt" },
  { href: "/autopsy", label: "The token autopsy", slot: "autopsy" },
];

/**
 * One quiet row under the form: not a gate, not a button. Every target is a baked page, so nothing here starts a paid job.
 * Spacing and the short-viewport rules live in landing.css (`landing-discover`).
 */
export function DiscoveryLinks(): React.JSX.Element {
  return (
    <nav aria-label="More to explore" data-slot="landing-discover" className="type-tag flex flex-wrap items-center gap-x-4 gap-y-1">
      <span aria-hidden="true" className="opacity-60">
        Also
      </span>
      {DISCOVERY_LINKS.map((link) => (
        <Link key={link.slot} href={link.href} data-slot={`landing-discover-${link.slot}`} className="landing-discover-link">
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
