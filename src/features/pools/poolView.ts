import type {
  PoolDetails,
  PoolEquipment,
  PoolListItem,
  PoolProperty,
  PoolWater,
  WaterKey,
  WaterReading,
} from "@/api/types";
import { keyOf, POOL_TYPE, SURFACE_TYPE, WATER_TYPE } from "@/features/pool-registration/store";
import { MONTHS } from "@/lib/format";
import { colors } from "@/lib/tailwind";

/** Display helpers shared by Home, Pool detail, My pools and My pool detail (backend enums -> the design's labels). */

/** "Calle de Alcalá 125, 28009 Madrid" */
export function formatAddress(property?: Pick<PoolProperty, "address" | "city" | "postalCode"> | null) {
  if (!property) return "";
  const place = [property.postalCode, property.city].filter(Boolean).join(" ");
  return [property.address, place].filter(Boolean).join(", ");
}

/** Pool address for a `GET /pools` row. */
export const poolAddress = (pool: PoolListItem) => formatAddress(pool.propertyId);

export const poolPhoto = (photos?: string[]) => photos?.[0];

/** Wizard label of a backend enum value ("" when it is not one the wizard offers, e.g. UNKNOWN is "I don't know"). */
export const typeLabel = (map: Record<string, string>, value?: string) => keyOf(map, value);

/** Specification row text: wizard label, "Not specified" for UNKNOWN, the raw value for anything else, "—" when empty. */
function specLabel(map: Record<string, string>, value?: string) {
  if (!value) return "—";
  if (value === "UNKNOWN") return "Not specified";
  return keyOf(map, value) || value;
}
export const poolTypeText = (v?: string) => specLabel(POOL_TYPE, v);
export const waterTypeText = (v?: string) => specLabel(WATER_TYPE, v);
export const surfaceTypeText = (v?: string) => specLabel(SURFACE_TYPE, v);

const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const trimNumber = (n: number) => String(Math.round(n * 100) / 100);

/** volumeM3 -> litres */
export const volumeLitres = (volumeM3?: number) =>
  volumeM3 === undefined || volumeM3 === null ? undefined : Math.round(volumeM3 * 1000);

/** "48 m³ (48,000 L)" */
export const volumeText = (volumeM3?: number) =>
  volumeM3 === undefined || volumeM3 === null
    ? "—"
    : `${trimNumber(volumeM3)} m³ (${thousands(volumeLitres(volumeM3) as number)} L)`;

/** "8m × 4m (Depth 1.2m - 2.1m)" */
export function dimensionsText(p: { length?: number; width?: number; depth?: number; maxDepth?: number }) {
  const depth =
    p.depth !== undefined && p.maxDepth !== undefined && p.maxDepth !== p.depth
      ? `Depth ${trimNumber(p.depth)}m - ${trimNumber(p.maxDepth)}m`
      : p.depth !== undefined
        ? `Depth ${trimNumber(p.depth)}m`
        : "";
  if (p.length === undefined || p.width === undefined) return depth || "—";
  return `${trimNumber(p.length)}m × ${trimNumber(p.width)}m${depth ? ` (${depth})` : ""}`;
}

/** "10 m" for a My pool detail box ("" when not set) */
export const metres = (v?: number) => (v === undefined || v === null ? "" : `${trimNumber(v)} m`);

// ─── Water ────────────────────────────────────────────────────

/** Labels as the design draws them (the chlorine unit label is still open: Q-45). */
export const WATER_META: Record<WaterKey, { label: string; unit?: string }> = {
  ph: { label: "pH" },
  chlorine: { label: "Chlorine", unit: "mg/L" },
  alkalinity: { label: "Alkalinity", unit: "ppm" },
  temperature: { label: "Temperature", unit: "°C" },
};
export const WATER_KEYS = Object.keys(WATER_META) as WaterKey[];

export const readingOf = (readings: WaterReading[] | undefined, key: WaterKey) =>
  readings?.find((r) => r.key === key);

/** 7.3 -> "7.3", 24 -> "24", 7.349 -> "7.35" */
export const valueText = (n: number) => trimNumber(n);

export type ReadingStatus = "optimal" | "high" | "low";

/** Port of feature/history/model/chemistry_reading.dart, filled from a backend reading. */
export interface ChemistryReading {
  label: string;
  displayValue: string;
  unit?: string;
  value: number;
  min: number;
  max: number;
  optimalMin: number;
  optimalMax: number;
  rangeLabel: string;
  status: ReadingStatus;
  statusText: string;
}

/** null when the backend has no range or no numeric value for it. */
export function toChemistryReading(r: WaterReading): ChemistryReading | null {
  const meta = WATER_META[r.key as WaterKey];
  if (!meta || !r.range || r.status === "UNKNOWN" || !Number.isFinite(r.value)) return null;
  const status: ReadingStatus = r.status === "GOOD" ? "optimal" : r.direction === "HIGH" ? "high" : "low";
  const { min, max, goodFrom, goodTo } = r.range;
  return {
    label: meta.label,
    displayValue: valueText(r.value),
    unit: meta.unit,
    value: r.value,
    min,
    max,
    optimalMin: goodFrom,
    optimalMax: goodTo,
    rangeLabel: `${valueText(goodFrom)}–${valueText(goodTo)}`,
    status,
    statusText: status === "optimal" ? "Optimal" : status === "high" ? "High" : "Low",
  };
}

export const OVERALL: Record<PoolWater["overall"], { title: string; description: string; color: string }> = {
  BALANCED: {
    title: "Water balanced",
    description: "All chemical parameters are within safe operating bands. Water is safe and ready for swimming.",
    color: colors.success,
  },
  WATCH: {
    title: "Water needs watching",
    description:
      "Some parameters are slightly outside their ideal band. Your technician will adjust them on the next visit.",
    color: colors.warning,
  },
  ATTENTION: {
    title: "Water needs attention",
    description: "One or more parameters are well outside their safe band. Contact us if you have any concerns.",
    color: colors.danger,
  },
  NO_DATA: {
    title: "No readings yet",
    description: "Water readings appear here after the first visit report is approved.",
    color: colors.muted,
  },
};

/** "01 APR" */
export function chartDate(value: string) {
  const d = new Date(value);
  return isNaN(d.getTime()) ? "" : `${String(d.getDate()).padStart(2, "0")} ${MONTHS[d.getMonth()].toUpperCase()}`;
}

// ─── Equipment ────────────────────────────────────────────────

/** Equipment still installed (the list also returns REPLACED / REMOVED rows). */
export const installedEquipment = (items: PoolEquipment[]) =>
  items.filter((e) => e.status !== "REMOVED" && e.status !== "REPLACED");

const EXPIRING_SOON_DAYS = 90;

export interface WarrantyBadge {
  text: string;
  color: string;
}

/** Warranty chip of an equipment row; "expires in N days" is computed on the phone. */
export function warrantyBadge(e: PoolEquipment): WarrantyBadge {
  if (e.warrantyStatus === "EXPIRED") return { text: "Warranty expired", color: colors.danger };
  if (e.warrantyStatus === "VALID" && e.warrantyEndsAt) {
    const end = new Date(e.warrantyEndsAt);
    const days = Math.max(1, Math.ceil((end.getTime() - Date.now()) / 86400000));
    if (days <= EXPIRING_SOON_DAYS) {
      return { text: `Expiring in ${days} day${days === 1 ? "" : "s"}`, color: colors.warning };
    }
    return { text: `Active (until ${MONTHS[end.getMonth()]} ${end.getFullYear()})`, color: colors.success };
  }
  return { text: "No warranty info", color: colors.placeholder };
}

// ─── Next visit ───────────────────────────────────────────────

const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

/** "10:00 – 12:00" = scheduledAt to scheduledAt + plannedDurationMinutes */
export function visitTimeRange(visit: NonNullable<PoolDetails["nextVisit"]>) {
  const start = new Date(visit.scheduledAt);
  const end = new Date(start.getTime() + (visit.plannedDurationMinutes ?? 60) * 60000);
  return `${hhmm(start)} – ${hhmm(end)}`;
}
