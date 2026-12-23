/**
 * Backend contract types (backend_purepool, base path /api/v1).
 *   success: { success: true, data, meta? }
 *   failure: { success: false, error: { code, message } }   (read with src/lib/errors.ts)
 * Ids: service views use `id`, raw documents `_id` (qa.md Q-30) - use idOf() when a row may have either.
 */
import type { Role } from "@/config/roles";

export interface ApiMeta {
  page?: number;
  limit?: number;
  total?: number;
  /** per-tab totals on list endpoints */
  counts?: Record<string, number>;
  unread?: number;
  [key: string]: unknown;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data: T;
  meta?: ApiMeta;
}

export interface ApiErrorBody {
  success: false;
  error: { code: string; message: string };
}

export type Locale = "en" | "es" | "fr" | "de" | "nl";
export type AccountStatus = "PENDING_REVIEW" | "APPROVED" | "REJECTED" | "SUSPENDED";

export interface NotificationPreferences {
  email?: boolean;
  push?: boolean;
  visitReminders?: boolean;
  reports?: boolean;
  billing?: boolean;
}

/** `GET /auth/me` and `data.user` of login / register */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: Role;
  accountStatus: AccountStatus;
  emailVerified: boolean;
  preferredLocale?: Locale;
  avatarUrl?: string | null;
  notificationPreferences?: NotificationPreferences;
  deletionRequestedAt?: string | null;
  lastLoginAt?: string | null;
}

/** login / register / refresh */
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  tokenType: "Bearer";
}

export interface AuthSession extends AuthTokens {
  user: AuthUser;
  /** register only */
  nextStep?: string;
}

/** `GET /onboarding` → `nextStep` */
export type OnboardingStep =
  | "VERIFY_EMAIL"
  | "POOL_DETAILS"
  | "SUBMIT_FOR_REVIEW"
  | "WAITING_FOR_APPROVAL"
  | "REVIEWED"
  | "DONE";

export interface OnboardingStatus {
  accountStatus: AccountStatus;
  emailVerified: boolean;
  nextStep: OnboardingStep;
  signup?: Record<string, unknown> | null;
  pools: (Record<string, unknown> & { _id: string; missingFields?: string[] })[];
}

/** `POST /uploads` → `data[]` */
export interface UploadedFile {
  url: string;
  mimeType: string;
  size: number;
}

export interface NotificationItem {
  _id: string;
  kind?: string;
  title: string;
  body?: string;
  readAt?: string | null;
  resourceType?: string;
  resourceId?: string;
  createdAt: string;
}

export interface NotificationQuery {
  page?: number;
  limit?: number;
  unread?: boolean;
}

/** `property` of a pool (`GET /pools/:id` → `property`; populated `propertyId` in `GET /pools`). */
export interface PoolProperty {
  _id: string;
  name?: string;
  address?: string;
  city?: string;
  postalCode?: string;
  location?: { lat?: number; lng?: number };
}

export type PoolStatus = "DRAFT" | "PENDING_VERIFICATION" | "VERIFIED" | "ACTIVE" | "ARCHIVED";

/** Pool document (backend models/pools.model.js). Enums are free strings on the model; the onboarding values are listed. */
export interface Pool {
  _id: string;
  customerId: string;
  propertyId: string;
  name: string;
  poolType?: "RESIDENTIAL" | "COMMERCIAL" | "UNKNOWN" | string;
  shape?: string;
  length?: number;
  width?: number;
  depth?: number;
  maxDepth?: number;
  /** cubic metres (the app asks for litres: x1000) */
  volumeM3?: number;
  waterType?: "SALTWATER" | "CHLORINE" | "UNKNOWN" | "OTHER" | string;
  surfaceType?: "TILE" | "LINER_VINYL" | "POLYESTER_FIBREGLASS" | "UNKNOWN" | "OTHER" | string;
  photos?: string[];
  status: PoolStatus;
  equipmentNotes?: string;
  accessInstructions?: string;
  locationNotes?: string;
  notes?: string;
  /** Weekly visit day (1 = Monday … 5 = Friday) and time chosen by the customer. */
  preferredVisitWeekDay?: number;
  preferredVisitTime?: string;
  createdAt?: string;
}

/** `GET /pools` row: lean pool with `propertyId` populated (`name address city postalCode location`). */
export interface PoolListItem extends Omit<Pool, "propertyId" | "customerId"> {
  propertyId: PoolProperty | null;
}

export interface PoolEquipment {
  _id: string;
  poolId: string;
  /** free text (catalog EQUIPMENT_TYPE name) */
  type: string;
  brand?: string;
  model?: string;
  serialNumber?: string;
  installedAt?: string;
  warrantyEndsAt?: string;
  status: "ACTIVE" | "REPAIR_NEEDED" | "REPLACED" | "REMOVED";
  condition?: "GOOD" | "AGEING" | "POOR";
  notes?: string;
  /** `GET /pools/:id/equipment` only */
  warrantyStatus?: "VALID" | "EXPIRED" | "UNKNOWN";
}

export type WaterKey = "ph" | "chlorine" | "alkalinity" | "temperature";

export interface WaterRange {
  min: number;
  goodFrom: number;
  goodTo: number;
  max: number;
}

/** backend services/shared/water.js `evaluateReadings` */
export interface WaterReading {
  key: string;
  name: string;
  value: number;
  unit: string;
  range: WaterRange | null;
  status: "GOOD" | "WARNING" | "BAD" | "UNKNOWN";
  direction?: "LOW" | "HIGH";
}

/** `GET /pools/:id` → `data` (customer view; only the parts the app reads are typed). */
export interface PoolDetails {
  pool: Pool;
  property: PoolProperty | null;
  equipment: PoolEquipment[];
  nextVisit: {
    _id: string;
    scheduledAt: string;
    plannedDurationMinutes?: number;
    status: string;
    /** populated `name avatarUrl`; null while no technician is assigned */
    technicianId?: { _id: string; name?: string; avatarUrl?: string | null } | null;
  } | null;
  latestWater: { recordedAt: string; readings: WaterReading[] } | null;
}

export type WaterOverall = "BALANCED" | "WATCH" | "ATTENTION" | "NO_DATA";

/** `GET /pools/:id/water` → `data` */
export interface PoolWater {
  poolId: string;
  recordedAt: string | null;
  recordedBy: string | null;
  overall: WaterOverall;
  readings: WaterReading[];
  ranges: Partial<Record<WaterKey, WaterRange & { name: string; unit: string }>>;
  /** oldest first */
  history: Partial<Record<WaterKey, { date: string; value: number }[]>>;
}

export type DocumentKind = "MANUAL" | "WARRANTY" | "CERTIFICATE" | "REPORT" | "CONTRACT" | "INVOICE" | "OTHER";

/** `GET /documents` row (lean). No file size on the backend. */
export interface PoolDocument {
  _id: string;
  poolId?: string;
  kind: DocumentKind;
  title: string;
  /** absolute (Cloudinary) or relative `/uploads/...` - open it through assetUrl() */
  url: string;
  mimeType?: string;
  createdAt: string;
}

export interface DocumentQuery {
  kind?: DocumentKind;
  sort?: "newest" | "oldest" | "name";
  page?: number;
  limit?: number;
}

/** Rows come with `id` (service views) or `_id` (raw documents). */
export const idOf = (row: { id?: string; _id?: string }) => (row.id ?? row._id) as string;
