import { describe, expect, it } from "vitest";
import { normalizeArabicKey, normalizeKey } from "@/lib/search/normalize";

describe("search normalization", () => {
  it("preserves meaningful scripts while trimming and folding Latin case", () => {
    expect(normalizeKey("  Noor  ")).toBe("noor");
    expect(normalizeKey("আলো")).toBe("আলো");
    expect(normalizeKey("عبد الرحمن")).toBe("عبد الرحمن");
  });

  it("removes Arabic optional vowel marks but not Bengali marks", () => {
    expect(normalizeArabicKey("نُور")).toBe("نور");
    expect(normalizeArabicKey("نـور")).toBe("نور");
    expect(normalizeKey("নূর")).toBe("নূর");
  });

  it("removes extended Arabic harakat without altering neighboring letters", () => {
    expect(normalizeArabicKey("ن\u08F0ور")).toBe("نور");
  });

  it("keeps Bengali combining characters after NFC normalization", () => {
    const decomposed = "ক\u09be";
    expect(normalizeKey(decomposed)).toBe(decomposed.normalize("NFC"));
    expect(normalizeKey(decomposed)).toContain("\u09be");
  });
});
