export type FxLotInput = {
  usdSent: number;
  feeUsd: number;
  audReceived: number;
};

export type AlertDirection = "above" | "below";

export type Guidance = {
  label: string;
  headline: string;
  detail: string;
  tone: "positive" | "neutral" | "caution";
};

export type ConversionBasisGuidance = {
  label: "AUD stronger than entry" | "AUD weaker than entry" | "Near your conversion basis";
  action: "aud-to-usd" | "usd-to-aud" | "hold";
  headline: string;
  detail: string;
  moveSinceEntryPercent: number;
  currentUsdValue: number;
  originalAudPerUsd: number;
};

export const clampRate = (rate: number) => Math.max(0.6, Math.min(0.8, rate));

export function getScenarioBands(baseRate: number) {
  const base = clampRate(baseRate);
  return {
    bear: Math.max(0.6, Number((base - 0.055).toFixed(4))),
    base: Number(base.toFixed(4)),
    bull: Math.min(0.8, Number((base + 0.045).toFixed(4))),
  };
}

export function usdToAud(usdAmount: number, audUsdRate: number) {
  if (!Number.isFinite(usdAmount) || !Number.isFinite(audUsdRate) || audUsdRate <= 0) return 0;
  return usdAmount / audUsdRate;
}

export function audToUsd(audAmount: number, audUsdRate: number) {
  if (!Number.isFinite(audAmount) || !Number.isFinite(audUsdRate) || audUsdRate <= 0) return 0;
  return audAmount * audUsdRate;
}

export function calculateLotValue(lot: FxLotInput, currentAudUsd: number) {
  const currentUsdValue = audToUsd(lot.audReceived, currentAudUsd);
  const unrealisedGainLoss = currentUsdValue - lot.usdSent;
  const gainLossPercent = lot.usdSent > 0 ? (unrealisedGainLoss / lot.usdSent) * 100 : 0;
  const originalAudPerUsd = lot.usdSent > lot.feeUsd ? lot.audReceived / (lot.usdSent - lot.feeUsd) : 0;
  return { currentUsdValue, unrealisedGainLoss, gainLossPercent, originalAudPerUsd };
}

export function getConversionBasisGuidance(lot: FxLotInput, currentAudUsd: number): ConversionBasisGuidance {
  const value = calculateLotValue(lot, currentAudUsd);
  const entryAudUsd = lot.audReceived > 0 ? (lot.usdSent - lot.feeUsd) / lot.audReceived : 0;
  const moveSinceEntryPercent = entryAudUsd > 0 ? ((currentAudUsd / entryAudUsd) - 1) * 100 : 0;

  if (moveSinceEntryPercent >= 1.5) {
    return {
      label: "AUD stronger than entry",
      action: "aud-to-usd",
      headline: "Your AUD buys more USD than when you converted it.",
      detail: "If the money is earmarked for USD investments or USD expenses, consider a planned AUD-to-USD tranche. This compares today’s reference rate with your recorded conversion basis; it does not predict the next move.",
      moveSinceEntryPercent,
      currentUsdValue: value.currentUsdValue,
      originalAudPerUsd: value.originalAudPerUsd,
    };
  }

  if (moveSinceEntryPercent <= -1.5) {
    return {
      label: "AUD weaker than entry",
      action: "usd-to-aud",
      headline: "A new USD-to-AUD conversion buys more AUD than at your recorded entry.",
      detail: "If you have planned AUD expenses, a measured USD-to-AUD tranche is relatively more favourable than at your conversion basis. Avoid reversing existing AUD to USD solely because of a single day’s rate move.",
      moveSinceEntryPercent,
      currentUsdValue: value.currentUsdValue,
      originalAudPerUsd: value.originalAudPerUsd,
    };
  }

  return {
    label: "Near your conversion basis",
    action: "hold",
    headline: "Today’s rate is close to your recorded conversion basis.",
    detail: "There is no clear reference-rate advantage in reversing the lot today. Let your planned currency needs and staged allocation guide the next transfer rather than trying to call a small move.",
    moveSinceEntryPercent,
    currentUsdValue: value.currentUsdValue,
    originalAudPerUsd: value.originalAudPerUsd,
  };
}

export function shouldTriggerAlert(currentRate: number, targetRate: number, direction: AlertDirection) {
  return direction === "above" ? currentRate >= targetRate : currentRate <= targetRate;
}

export function getGuidance(currentRate: number, lots: FxLotInput[], baseRate: number): Guidance {
  const bands = getScenarioBands(baseRate);
  const lotGain = lots.reduce((sum, lot) => sum + calculateLotValue(lot, currentRate).unrealisedGainLoss, 0);

  if (currentRate >= bands.base + 0.025) {
    return {
      label: "AUD relatively strong",
      headline: "The AUD is near the top of your base-case range.",
      detail: "If you plan to build USD investments, consider converting in planned tranches rather than waiting for a precise peak.",
      tone: "positive",
    };
  }
  if (currentRate <= bands.base - 0.025) {
    return {
      label: "AUD relatively weak",
      headline: "The AUD is below the middle of your base-case range.",
      detail: "Avoid rushing a large AUD-to-USD conversion solely on today’s level. Keep any long-term plan disciplined and staged.",
      tone: "caution",
    };
  }
  return {
    label: lotGain >= 0 ? "Inside the base range" : "Neutral reference point",
    headline: "The rate sits inside your base-case range.",
    detail: "A measured tranche plan is usually more useful than trying to call the exact turning point.",
    tone: "neutral",
  };
}
