import { notFound } from "next/navigation";
import { MotionSpecimen } from "./specimen";

// Dev-only: the two D-064 motion pilots at 375x812 on the aura base, headline above and body below. 404 in production.
// `?standin=1` loads the gitignored local stand-in clips; `?only=<id>` shows one pilot bare, for screenshots.
export default async function MotionSpecimenPage({
  searchParams,
}: {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<React.JSX.Element> {
  if (process.env.NODE_ENV === "production") notFound();
  const params = await searchParams;
  const only = typeof params.only === "string" ? params.only : null;
  return <MotionSpecimen useStandIn={params.standin === "1"} only={only} />;
}
