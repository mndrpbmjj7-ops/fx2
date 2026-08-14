export type Stage1MarketPoint = { date: string; rate: number };
export type Stage1Market = {
  rate: number;
  asOf: string;
  points: Stage1MarketPoint[];
  high: number;
  low: number;
  source: "Frankfurter";
};

const periodDays = { "1W": 7, "1M": 31, "3M": 93, "1Y": 366, "2Y": 732 } as const;
export type Stage1Period = keyof typeof periodDays;

function isoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

export async function fetchAudUsdReferenceHistory(period: Stage1Period): Promise<Stage1Market> {
  const end = new Date();
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - periodDays[period]);
  const response = await fetch(`https://api.frankfurter.dev/v2/rates?base=AUD&quotes=USD&from=${isoDate(start)}&to=${isoDate(end)}`);
  if (!response.ok) throw new Error("Reference-rate request failed");
  const rows = await response.json() as Array<{ date: string; rate: number }>;
  const points = rows
    .filter(row => Number.isFinite(row.rate))
    .map(row => ({ date: `${row.date}T00:00:00.000Z`, rate: Number(row.rate.toFixed(4)) }))
    .sort((a, b) => a.date.localeCompare(b.date));
  const last = points.at(-1);
  if (!last) throw new Error("No AUD/USD reference rates returned");
  const values = points.map(point => point.rate);
  return { rate: last.rate, asOf: last.date, points, high: Math.max(...values), low: Math.min(...values), source: "Frankfurter" };
}

