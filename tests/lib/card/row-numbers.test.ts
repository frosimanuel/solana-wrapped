import { describe, expect, it } from "vitest";
import { genericCardModel, type CardModel } from "@/lib/card/model";
import { otherRows } from "@/lib/card/render";

// R3-01 (critic round 3): with the hero taken from row 02, the shared image read "01 … 03".
describe("card rows around the hero", () => {
  const base = genericCardModel();
  const model: CardModel = { ...base, rows: ["640 trades", "12x after you sold MIHAO", "4 dead tokens"], heroIndex: 1 };

  it("numbers the remaining rows among themselves", () => {
    expect(otherRows(model)).toEqual([
      { num: "01", text: "640 trades" },
      { num: "02", text: "4 dead tokens" },
    ]);
  });

  it("keeps every row when the hero index is out of range", () => {
    expect(otherRows({ ...model, heroIndex: 9 }).map((r) => r.num)).toEqual(["01", "02", "03"]);
  });
});
