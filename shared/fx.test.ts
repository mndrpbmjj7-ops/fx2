import { describe, expect, it } from "vitest";
import { audToUsd, calculateLotValue, getConversionBasisGuidance, getGuidance, getScenarioBands, shouldTriggerAlert, usdToAud } from "./fx";

describe("currency calculations", () => {
  it("converts accurately in both directions", () => {
    expect(audToUsd(50000, 0.705)).toBeCloseTo(35250, 6);
    expect(usdToAud(35250, 0.705)).toBeCloseTo(50000, 6);
  });

  it("calculates a lot's current USD value and gain after the original fee", () => {
    const result = calculateLotValue({ usdSent: 34000, feeUsd: 144.63, audReceived: 50530.49 }, 0.705);
    expect(result.currentUsdValue).toBeCloseTo(35623.99545, 5);
    expect(result.unrealisedGainLoss).toBeCloseTo(1623.99545, 5);
  });
});

describe("scenario and decision logic", () => {
  it("keeps scenario bands inside the required range", () => {
    expect(getScenarioBands(0.79)).toEqual({ bear: 0.735, base: 0.79, bull: 0.8 });
  });

  it("triggers alerts on the expected side of the target", () => {
    expect(shouldTriggerAlert(0.73, 0.72, "above")).toBe(true);
    expect(shouldTriggerAlert(0.71, 0.72, "above")).toBe(false);
    expect(shouldTriggerAlert(0.67, 0.68, "below")).toBe(true);
  });

  it("uses plain language when a rate is near the top of the base range", () => {
    const guidance = getGuidance(0.74, [], 0.71);
    expect(guidance.headline).toContain("top of your base-case range");
  });

  it("recommends an AUD-to-USD tranche when AUD is materially stronger than the recorded basis", () => {
    const result = getConversionBasisGuidance({ usdSent: 34000, feeUsd: 144.63, audReceived: 50530.49 }, 0.705);
    expect(result.action).toBe("aud-to-usd");
    expect(result.currentUsdValue).toBeGreaterThan(34000);
  });

  it("recommends a USD-to-AUD tranche when AUD is materially weaker than the recorded basis", () => {
    const result = getConversionBasisGuidance({ usdSent: 34000, feeUsd: 144.63, audReceived: 50530.49 }, 0.64);
    expect(result.action).toBe("usd-to-aud");
    expect(result.moveSinceEntryPercent).toBeLessThan(-1.5);
  });

  it("holds when the current reference rate is close to the conversion basis", () => {
    const result = getConversionBasisGuidance({ usdSent: 10000, feeUsd: 0, audReceived: 14285.71 }, 0.7);
    expect(result.action).toBe("hold");
  });
});
