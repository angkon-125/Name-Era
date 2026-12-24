import { describe, expect, it } from "vitest";
import { readFavorites, writeFavorites } from "@/lib/storage/preferences";

describe("local preferences", () => {
  it("stores only unique favorite IDs and reloads them", () => {
    expect(writeFavorites(["noor-ar-001", "noor-ar-001", "maya-bn-001"])).toBe(true);
    expect(readFavorites().value).toEqual(["noor-ar-001", "maya-bn-001"]);
  });

  it("does not throw when storage is unavailable", () => {
    const original = Object.getOwnPropertyDescriptor(window, "localStorage");
    Object.defineProperty(window, "localStorage", { configurable: true, get: () => { throw new Error("blocked"); } });
    expect(() => writeFavorites(["noor-ar-001"])).not.toThrow();
    expect(readFavorites().available).toBe(false);
    if (original) Object.defineProperty(window, "localStorage", original);
  });
});
