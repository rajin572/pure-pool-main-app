/** Service requests (backend models/requests.model.js + requests.service.js `requestView`). Dates are UTC ISO. */

export type ServiceRequestKind = "EQUIPMENT" | "WATER_QUALITY" | "CLEANING" | "EMERGENCY" | "INSPECTION" | "OTHER";
export type ServiceRequestUrgency = "LOW" | "NORMAL" | "HIGH" | "URGENT" | "EMERGENCY";
export type ServiceRequestStatus = "NEW" | "ASSIGNED" | "IN_PROGRESS" | "DONE" | "CANCELLED";
/** `customerStatus` is derived by the backend: NEW -> SUBMITTED, ASSIGNED -> SCHEDULED, DONE -> COMPLETED, others unchanged. */
export type ServiceRequestCustomerStatus = "SUBMITTED" | "SCHEDULED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

/** `POST /service-requests` body (zod strict: only these keys). */
export interface CreateServiceRequestBody {
  poolId: string;
  kind: ServiceRequestKind;
  urgency: ServiceRequestUrgency;
  description: string;
  attachments?: string[];
}

export interface ServiceRequest {
  _id: string;
  /** "SR-2026-0163" */
  number: string;
  kind: ServiceRequestKind;
  urgency: ServiceRequestUrgency;
  description: string;
  attachments?: string[];
  status: ServiceRequestStatus;
  customerStatus: ServiceRequestCustomerStatus;
  /** kind label, e.g. "Equipment breakdown" */
  title: string;
  cancelReason?: string;
  assignedAt?: string;
  resolvedAt?: string;
  createdAt: string;
  /** populated `name` (list) / `name propertyId{address city}` (detail) */
  poolId?: {
    _id: string;
    name?: string;
    propertyId?: { _id?: string; address?: string; city?: string } | null;
  } | null;
  /** populated `name` (+ `phone` on the detail) once assigned */
  technicianId?: { _id: string; name?: string; phone?: string } | null;
  /** populated visit (list: `scheduledAt status technicianId`) */
  visitId?: { _id: string; scheduledAt?: string; status?: string } | null;
}

/** `GET /service-requests/:id` -> `data` (customer view). */
export interface ServiceRequestDetail extends ServiceRequest {
  /** opened automatically for URGENT / EMERGENCY requests */
  incident?: { _id: string; status: string; severity: string; number: string } | null;
  /** set once a visit exists; whatWasDone / report only for an approved report */
  visitSummary?: {
    scheduledAt?: string;
    arrivedAt?: string;
    leftAt?: string;
    durationMinutes?: number;
    whatWasDone?: string;
    reportId?: string;
    reportStatus?: string;
  } | null;
}

export type ServiceRequestTab = "open" | "scheduled" | "resolved";

export interface ServiceRequestListQuery {
  /** the design has no tabs: omitted = every request, newest first */
  tab?: ServiceRequestTab;
  page?: number;
  limit?: number;
}

/** `POST /service-requests` -> `data` (the created request plus the incident id when one was opened). */
export type CreateServiceRequestResult = ServiceRequest & { incidentId?: string };
