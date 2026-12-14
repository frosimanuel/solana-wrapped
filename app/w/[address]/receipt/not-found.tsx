import { Gone } from "@/components/landing/Gone";

/** Shown with HTTP 404 when the receipt page has no report to read: never made, or expired from the cache. */
export default function ReceiptGone(): React.JSX.Element {
  return (
    <Gone
      title="This report expired."
      body="Reports are only kept for a short while, so there is nothing to print a receipt from. Reopen your year and it will be ready in about a minute."
      action="Reopen your year"
    />
  );
}
