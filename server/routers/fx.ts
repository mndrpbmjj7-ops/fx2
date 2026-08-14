import { z } from "zod";
import { createFxLot, createRateAlert, deactivateRateAlert, deleteFxLot, listActiveRateAlerts, listFxLots, listRateAlerts, markRateAlertTriggered } from "../db";
import { callDataApi } from "../_core/dataApi";
import { protectedProcedure, publicProcedure, router } from "../_core/trpc";
import { shouldTriggerAlert } from "@shared/fx";

const rangeMap = {
  "1W": "5d",
  "1M": "1mo",
  "3M": "3mo",
  "1Y": "1y",
  "2Y": "2y",
} as const;

type RangeKey = keyof typeof rangeMap;

const fallbackDayMap: Record<RangeKey, number> = { "1W": 7, "1M": 31, "3M": 93, "1Y": 366, "2Y": 732 };

function isoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function mapFrankfurterHistory(data: { rates?: Record<string, Record<string, number>> }) {
  const points = Object.entries(data.rates ?? {})
    .map(([date, currencies]) => ({ date: new Date(`${date}T00:00:00.000Z`).toISOString(), rate: currencies.USD }))
    .filter((point): point is { date: string; rate: number } => Number.isFinite(point.rate))
    .map(point => ({ ...point, rate: Number(point.rate.toFixed(4)) }))
    .sort((a, b) => a.date.localeCompare(b.date));
  const lastPoint = points.at(-1);
  if (!lastPoint || !Number.isFinite(lastPoint.rate)) throw new Error("AUD/USD fallback data is temporarily unavailable");
  const rate = lastPoint.rate;
  const values = points.map(point => point.rate);
  return {
    rate: Number(rate.toFixed(4)),
    asOf: lastPoint.date,
    points,
    high: Number(Math.max(...values).toFixed(4)),
    low: Number(Math.min(...values).toFixed(4)),
    source: "ECB reference rates via Frankfurter",
  };
}

async function loadFrankfurterFallback(range: RangeKey) {
  const end = new Date();
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - fallbackDayMap[range]);
  const response = await fetch(`https://api.frankfurter.app/${isoDate(start)}..${isoDate(end)}?from=AUD&to=USD`);
  if (!response.ok) throw new Error(`Fallback market-data request failed (${response.status})`);
  return mapFrankfurterHistory(await response.json());
}

async function loadAudUsdMarket(range: RangeKey) {
  try {
    const data = (await callDataApi("YahooFinance/get_stock_chart", {
    query: {
      symbol: "AUDUSD=X",
      region: "US",
      interval: "1d",
      range: rangeMap[range],
      includeAdjustedClose: "true",
      events: "div,split",
    },
    })) as any;
    const result = data?.chart?.result?.[0];
    const closes = result?.indicators?.quote?.[0]?.close ?? [];
    const timestamps = result?.timestamp ?? [];
    const points = timestamps
      .map((timestamp: number, index: number) => ({ timestamp, rate: closes[index] }))
      .filter((point: { timestamp: number; rate: number | null }) => typeof point.rate === "number")
      .map((point: { timestamp: number; rate: number }) => ({
        date: new Date(point.timestamp * 1000).toISOString(),
        rate: Number(point.rate.toFixed(4)),
      }));
    const rate = Number(result?.meta?.regularMarketPrice ?? points.at(-1)?.rate);
    if (!Number.isFinite(rate) || points.length === 0) throw new Error("AUD/USD market data is temporarily unavailable");
    const values = points.map((point: { rate: number }) => point.rate);
    const high = Math.max(...values);
    const low = Math.min(...values);
    return {
      rate: Number(rate.toFixed(4)),
      asOf: result?.meta?.regularMarketTime ? new Date(result.meta.regularMarketTime * 1000).toISOString() : new Date().toISOString(),
      points,
      high: Number(high.toFixed(4)),
      low: Number(low.toFixed(4)),
      source: "Yahoo Finance",
    };
  } catch (primaryError) {
    try {
      return await loadFrankfurterFallback(range);
    } catch {
      throw primaryError;
    }
  }
}

export const fxRouter = router({
  market: publicProcedure
    .input(z.object({ range: z.enum(["1W", "1M", "3M", "1Y", "2Y"]) }))
    .query(({ input }) => loadAudUsdMarket(input.range)),
  lots: router({
    list: protectedProcedure.query(({ ctx }) => listFxLots(ctx.user.id)),
    create: protectedProcedure
      .input(z.object({
        transactionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        usdSent: z.number().positive(),
        feeUsd: z.number().min(0),
        audReceived: z.number().positive(),
      }))
      .mutation(async ({ ctx, input }) => {
        await createFxLot({
          userId: ctx.user.id,
          transactionDate: input.transactionDate,
          usdSent: input.usdSent.toFixed(2),
          feeUsd: input.feeUsd.toFixed(2),
          audReceived: input.audReceived.toFixed(2),
        });
        return { success: true };
      }),
    remove: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      await deleteFxLot(input.id, ctx.user.id);
      return { success: true };
    }),
  }),
  alerts: router({
    list: protectedProcedure.query(({ ctx }) => listRateAlerts(ctx.user.id)),
    create: protectedProcedure
      .input(z.object({ targetRate: z.number().min(0.6).max(0.8), direction: z.enum(["above", "below"]) }))
      .mutation(async ({ ctx, input }) => {
        await createRateAlert({ userId: ctx.user.id, targetRate: input.targetRate.toFixed(4), direction: input.direction });
        return { success: true };
      }),
    deactivate: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      await deactivateRateAlert(input.id, ctx.user.id);
      return { success: true };
    }),
    evaluate: protectedProcedure.mutation(async ({ ctx }) => {
      const market = await loadAudUsdMarket("1W");
      const activeAlerts = await listActiveRateAlerts(ctx.user.id);
      const triggered = activeAlerts.filter(alert => shouldTriggerAlert(market.rate, Number(alert.targetRate), alert.direction));
      await Promise.all(triggered.map(alert => markRateAlertTriggered(alert.id, ctx.user.id, market.rate)));
      return { rate: market.rate, triggered: triggered.length };
    }),
  }),
});
