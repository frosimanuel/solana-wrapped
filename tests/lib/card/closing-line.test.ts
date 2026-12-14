import { describe, expect, it } from "vitest";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { buildSharePayload } from "@/lib/api/share-card";
import { buildCardModel, CARD_CLOSING_LINE, genericCardModel } from "@/lib/card/model";
import { reportSchema } from "@/lib/report/types";

const report = reportSchema.parse(mihaoJson);

describe("card closing line and address (W1.7, W1.4)", () => {
  it("is the exact closing line on a report card", () => {
    const model = buildCardModel(buildSharePayload(report, 0));
    expect(CARD_CLOSING_LINE).toBe("That's the story. Your receipt is next door.");
    expect(model.closing).toBe(CARD_CLOSING_LINE);
  });

  it("carries the full address the receipt routes need", () => {
    const model = buildCardModel(buildSharePayload(report, 0));
    expect(model.address).toBe(report.address);
  });

  it("has no closing line and no address on the generic card, which has no receipt", () => {
    const model = genericCardModel();
    expect(model.closing).toBeNull();
    expect(model.address).toBe("");
  });

  it("leaves the rows untouched", () => {
    const model = buildCardModel(buildSharePayload(report, 0));
    expect(model.rows.join(" ")).not.toContain("receipt");
  });
});
