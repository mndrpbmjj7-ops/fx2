import { describe, expect, it } from "vitest";
import { mapFrankfurterHistory } from "./fx";

describe("Frankfurter AUD/USD fallback mapping", () => {
  it("maps ECB-reference history into chart points and summary values", () => {
    const result = mapFrankfurterHistory({
      rates: {
        "2026-08-10": { USD: 0.701234 },
        "2026-08-11": { USD: 0.708765 },
        "2026-08-12": { USD: 0.705432 },
      },
    });
    expect(result.rate).toBe(0.7054);
    expect(result.low).toBe(0.7012);
    expect(result.high).toBe(0.7088);
    expect(result.points).toHaveLength(3);
    expect(result.source).toContain("ECB");
  });
});

