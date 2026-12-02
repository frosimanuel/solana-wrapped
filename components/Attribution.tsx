import { ATTRIBUTION_TEXT, ATTRIBUTION_URL } from "@/lib/content/attribution";

export { ATTRIBUTION_TEXT, ATTRIBUTION_URL };

export function Attribution(): React.JSX.Element {
  return (
    <a
      href={ATTRIBUTION_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="text-meta text-muted-foreground underline-offset-4 hover:underline"
    >
      {ATTRIBUTION_TEXT}
    </a>
  );
}
