import { buildSharePayload } from "@/lib/card/share-payload";
import type { Report } from "@/lib/report/types";
import { buildCardModel, type CardModel } from "./model";

/**
 * The model the card slide draws, built the way the share image's model is built (`/api/share` stores
 * `buildSharePayload(report, now)`, the image route runs `buildCardModel` on it). `now` only feeds `createdAt`, which the
 * model never reads, so the slide and the image agree for the same report.
 */
export function cardModelForReport(report: Report): CardModel {
  return buildCardModel(buildSharePayload(report, 0));
}
