/** Port of feature/history/model/chemistry_reading.dart */
export type ReadingStatus = "optimal" | "high" | "low";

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
