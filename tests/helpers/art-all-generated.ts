import type * as Manifest from "@/lib/art/manifest";

/**
 * D-068: outside `/dev/art` an art id that is not generated renders nothing. Structure tests (class names, aria,
 * placement, motion hooks) still need the image in the markup, so they mock the manifest with this: the gate treats
 * every id as generated. It simulates the day real art lands; it never makes a placeholder reachable in the app.
 */
export function allArtGenerated(actual: typeof Manifest): typeof Manifest {
  // A test that needs the real gate (D-068) stubs ART_GATE=real.
  const realGate = (): boolean => process.env.ART_GATE === "real";
  return { ...actual, artVisible: (id, allowPlaceholder) => (realGate() ? actual.artVisible(id, allowPlaceholder) : true) };
}
