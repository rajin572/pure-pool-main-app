import type { ServiceRequestKind, ServiceRequestUrgency } from "@/api/serviceRequestTypes";
import { ImagesLink } from "@/config/images";

/** Port of service_request/model/service_category.dart */
export interface ServiceCategory {
  id: string;
  title: string;
  subtitle: string;
  iconAsset: number;
  /** backend `kind` sent by POST /service-requests */
  kind: ServiceRequestKind;
}

/** ServiceRequestController.categories. "General technical assistance" -> INSPECTION (backend label "General inquiry / inspection", Q-50 default). */
export const SERVICE_CATEGORIES: ServiceCategory[] = [
  {
    id: "equipment_breakdown",
    title: "Equipment breakdown",
    subtitle: "Pumps, filters, chlorinators, heating systems",
    iconAsset: ImagesLink.equipmentIcon,
    kind: "EQUIPMENT",
  },
  {
    id: "water_quality_issue",
    title: "Water quality issue",
    subtitle: "Cloudy water, algae blooms, chemical imbalances",
    iconAsset: ImagesLink.waterIcon,
    kind: "WATER_QUALITY",
  },
  {
    id: "cleaning_request",
    title: "Cleaning request",
    subtitle: "Deep tile line scrubbing, sediment vacuuming",
    iconAsset: ImagesLink.cleaningIcon,
    kind: "CLEANING",
  },
  {
    id: "emergency_maintenance",
    title: "Emergency maintenance",
    subtitle: "Pipe leaks, flooding, sudden electrical failure",
    iconAsset: ImagesLink.maintenanceIcon,
    kind: "EMERGENCY",
  },
  {
    id: "general_technical_assistance",
    title: "General technical assistance",
    subtitle: "Schedule adjustments, system operation questions",
    iconAsset: ImagesLink.assistanceIcon,
    kind: "INSPECTION",
  },
];

/** Max photos user can attach to a request. */
export const MAX_PHOTOS = 4;

export const URGENCY_LEVELS = ["Normal", "High", "Urgent"];

/** Design urgency chip -> backend `urgency` (an URGENT request, like the EMERGENCY kind, also opens an incident). */
export const URGENCY_VALUE: Record<string, ServiceRequestUrgency> = {
  Normal: "NORMAL",
  High: "HIGH",
  Urgent: "URGENT",
};
