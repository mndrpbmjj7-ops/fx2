import { describe, expect, it } from "vitest";
import { getPolicyEventMarkers, type PolicyChartPoint } from "./policyMarkers";

const points: PolicyChartPoint[] = [
  { date: "2024-08-14T00:00:00.000Z", rate: 0.67, label: "14 Aug" },
  { date: "2024-09-20T00:00:00.000Z", rate: 0.68, label: "20 Sep" },
  { date: "2024-09-24T00:00:00.000Z", rate: 0.69, label: "24 Sep" },
  { date: "2025-07-24T00:00:00.000Z", rate: 0.7, label: "24 Jul" },
  { date: "2025-07-31T00:00:00.000Z", rate: 0.71, label: "31 Jul" },
  { date: "2026-07-31T00:00:00.000Z", rate: 0.72, label: "31 Jul" },
  { date: "2026-08-14T00:00:00.000Z", rate: 0.71, label: "14 Aug" },
];

describe("policy event markers", () => {
  it("maps RBA, Fed, ECB and BOJ dates to their first available market session", () => {
    const institutions = {
      rba: ["2024-09-24", "2026-08-11"],
      fed: ["2024-09-18", "2026-07-29"],
      ecb: ["2024-09-12", "2025-07-24"],
      boj: ["2024-09-20", "2025-07-31"],
    };
    for (const dates of Object.values(institutions)) {
      const markers = getPolicyEventMarkers(points, dates);
      expect(markers).toHaveLength(2);
    }
  });

  it("excludes dates outside the selected historical period and prevents duplicate marker positions", () => {
    const markers = getPolicyEventMarkers(points, ["2024-01-01", "2024-09-18", "2024-09-19", "2027-01-01"]);
    expect(markers).toHaveLength(1);
    expect(markers[0].date).toBe("2024-09-20T00:00:00.000Z");
  });
});
