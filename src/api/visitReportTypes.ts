/** Customer view of a visit report (backend `visits.service.js` `customerReport`; customers only get APPROVED reports). */

export interface ReportReading {
  name: string;
  value: number;
  unit?: string;
}

export interface ReportPhoto {
  url: string;
}

export interface ReportChecklistItem {
  task: string;
  done: boolean;
}

export interface ReportChemical {
  name: string;
  quantity: number;
  unit?: string;
  /** always a non-empty string */
  description?: string;
}

export interface ReportTechnician {
  name: string;
  avatarUrl?: string;
}

export interface ReportPart {
  name: string;
  quantity: number;
  unit?: string;
}

/** `GET /visit-reports/:id` -> `data` */
export interface VisitReport {
  id: string;
  visitId: string;
  poolId: string;
  status: string;
  waterReadings: ReportReading[];
  beforePhotos: ReportPhoto[];
  afterPhotos: ReportPhoto[];
  checklist: ReportChecklistItem[];
  chemicals: ReportChemical[];
  parts: ReportPart[];
  customerNotes?: string;
  /** may be empty */
  recommendation?: string;
  technician?: ReportTechnician | null;
  /** ISO: when the technician arrived / left */
  arrivedAt?: string;
  departedAt?: string;
  durationMinutes?: number;
  approvedAt?: string;
  updatedAt?: string;
}

/** `GET /visit-reports` row: the report plus the summary fields (the list is the only source of technician name/title and date). */
export interface VisitReportRow extends VisitReport {
  /** the visit's `scheduledAt` */
  date?: string;
  visitType?: string;
  technicianName?: string;
  technicianTitle?: string;
  poolName?: string;
  ph?: number;
  chlorine?: number;
  alkalinity?: number;
  temperature?: number;
  photoCount?: number;
}

export interface VisitReportListQuery {
  limit?: number;
  page?: number;
  poolId?: string;
}
