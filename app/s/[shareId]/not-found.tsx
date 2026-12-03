import { Attribution } from "@/components/landing/Attribution";
import { Gone } from "@/components/landing/Gone";
import { SHARE_DAYS } from "@/lib/card/retention";

const GONE_COPY = `The link may be mistyped, or it is older than ${SHARE_DAYS} days. Share links last ${SHARE_DAYS} days, then they are deleted.`;

/** Shown with HTTP 404 when the share page calls notFound() for an unknown or expired id. */
export default function ShareGone(): React.JSX.Element {
  return <Gone title="That card is gone." body={GONE_COPY} action="Make yours" footer={<Attribution />} />;
}
