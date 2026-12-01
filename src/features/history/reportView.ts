import { go } from "@/features/profile/nav";
import { useGetPoolWaterQuery } from "@/api/poolApi";
import type { PoolWater, WaterKey, WaterReading } from "@/api/types";
import type { ReportReading, VisitReportRow } from "@/api/visitReportTypes";
import { WATER_KEYS } from "@/features/pools/poolView";
import { MONTHS } from "@/lib/format";

/** Shared by History, History details and Home "Recent activity" (visit reports, task 09). */

export type WaterRanges = PoolWater["ranges"];

/** Date a report row is listed under: the visit date (`date`), else when it was approved / last changed. */
export const reportDate = (r: Pick<VisitReportRow, "date" | "approvedAt" | "updatedAt">) =>
  r.date ?? r.approvedAt ?? r.updatedAt;

/** { day: "17", month: "May", header: "MAY 2026", sortKey } from the phone's time zone; null when the date is missing. */
export function dateParts(value?: string) {
  if (!value) return null;
  const d = new Date(value);
  if (isNaN(d.getTime())) return null;
  return {
    day: String(d.getDate()),
    month: MONTHS[d.getMonth()],
    header: `${MONTHS[d.getMonth()].toUpperCase()} ${d.getFullYear()}`,
    time: d.getTime(),
  };
}

/** "10:05" in the phone's time zone; "" when the value is missing or invalid */
export function timeText(value?: string) {
  if (!value) return "";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "";
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/** backend services/shared/water.js `readingKey` */
export function readingKey(name?: string): string {
  const n = String(name ?? "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
  if (n.startsWith("ph")) return "ph";
  if (n.includes("chlor")) return "chlorine";
  if (n.includes("alkal")) return "alkalinity";
  if (n.startsWith("temp")) return "temperature";
  return n;
}

/** backend `evaluateReading`: GOOD inside the band, WARNING between the band and min/max, BAD outside. */
export function evaluateReading(name: string, value: number, unit: string | undefined, ranges?: WaterRanges): WaterReading {
  const key = readingKey(name);
  const r = ranges?.[key as WaterKey];
  const base = { key, name, value, unit: unit || r?.unit || "" };
  if (!r || !Number.isFinite(value)) return { ...base, range: null, status: "UNKNOWN" };
  const range = { min: r.min, goodFrom: r.goodFrom, goodTo: r.goodTo, max: r.max };
  if (value >= r.goodFrom && value <= r.goodTo) return { ...base, range, status: "GOOD" };
  const direction = value < r.goodFrom ? "LOW" : "HIGH";
  const bad = (Number.isFinite(r.min) && value < r.min) || (Number.isFinite(r.max) && value > r.max);
  return { ...base, range, status: bad ? "BAD" : "WARNING", direction };
}

/** The report's four known readings, in the design's order (pH, chlorine, alkalinity, temperature), evaluated against the ranges. */
export function evaluateReport(readings: ReportReading[], ranges?: WaterRanges): WaterReading[] {
  return WATER_KEYS.flatMap((key) => {
    const r = readings.find((x) => readingKey(x.name) === key);
    return r ? [evaluateReading(r.name, Number(r.value), r.unit, ranges)] : [];
  });
}

/** "Water Optimal" / "Water Needs Watching" / "Water Needs Attention" for a list row; undefined while the ranges are not there. */
export function waterSummary(row: VisitReportRow, ranges?: WaterRanges): string | undefined {
  if (!ranges) return undefined;
  const evaluated = WATER_KEYS.flatMap((key) => {
    const value = row[key];
    return typeof value === "number" ? [evaluateReading(key, value, undefined, ranges)] : [];
  }).filter((r) => r.status !== "UNKNOWN");
  if (evaluated.length === 0) return undefined;
  if (evaluated.some((r) => r.status === "BAD")) return "Water Needs Attention";
  if (evaluated.some((r) => r.status === "WARNING")) return "Water Needs Watching";
  return "Water Optimal";
}

/** "Carlos Martínez · Water Optimal" (parts the backend has no value for are left out) */
export function useRowSubtitle(row: VisitReportRow) {
  const water = useGetPoolWaterQuery(row.poolId, { skip: !row.poolId });
  return [row.technicianName, waterSummary(row, water.data?.data.ranges)].filter(Boolean).join(" · ");
}

/** Opens History details. The list row is the only source of technician name/title and date, so they travel with the id. */
export function openReport(row: VisitReportRow) {
  const params: Record<string, string> = { id: row.id, poolId: row.poolId };
  const optional = { poolName: row.poolName, technicianName: row.technicianName, technicianTitle: row.technicianTitle, date: reportDate(row) };
  for (const [k, v] of Object.entries(optional)) if (v) params[k] = v;
  go("/(main)/history-details", params);
}
