import { notFound } from "next/navigation";
import { AuraSpecimen } from "./specimen";

// Dev-only specimen of the D-059 aura base: one full-screen hero per hue set, a motion toggle, and a Bricolage vs
// Unbounded comparison. 404 in production.
export default function AuraSpecimenPage(): React.JSX.Element {
  if (process.env.NODE_ENV === "production") notFound();
  return <AuraSpecimen />;
}
