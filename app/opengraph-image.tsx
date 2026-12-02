import { LANDING_OG_ALT, renderLandingOg } from "@/lib/landing-og/render";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = LANDING_OG_ALT;

export default async function Image(): Promise<Response> {
  return renderLandingOg();
}
