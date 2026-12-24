import { describe, expect, it } from "vitest";
import { CARD_SIZES } from "@/lib/card/draw";

describe("card sizes", () => {
  it("supports the required PNG dimensions", () => {
    expect(CARD_SIZES.square).toEqual({ width: 1080, height: 1080 });
    expect(CARD_SIZES.story).toEqual({ width: 1080, height: 1920 });
  });
});
