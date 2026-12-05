import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useSyncExternalStore } from "react";
import { onboardingApi, type PoolOnboardingBody } from "@/api/onboardingApi";
import type { OnboardingStatus } from "@/api/types";
import { uploadApi, uploadImages } from "@/api/uploadApi";
import { ImagesLink } from "@/config/images";
import { getErrorMessage } from "@/lib/errors";
import { errorMsg } from "@/lib/toast";
import { store as reduxStore } from "@/store/store";

/**
 * Port of feature/authentication/controller/pool_registration_controller.dart
 * (one GetX controller shared by the 7 pool-registration screens) as a module-level store.
 * Every step saves to POST /onboarding/pool; Confirmation submits with `submit: true`.
 */

/** "Not sure": what the website starts on, and what is sent when the customer picks nothing. */
export const NOT_SURE = "I don't know";
export const poolTypeOptions = ["Residential", "Commercial", NOT_SURE];
export const waterTreatmentOptions = ["Saltwater", "Chlorine", "I don't know", "Other"];
export const surfaceFinishOptions = ["Tile (Gresite)", "Liner / Vinyl", "Polyester / Fibreglass", "I don't know", "Other"];

export const poolShapeOptions = [
  { id: "rectangular", label: "Rectangular", icon: ImagesLink.rectangular },
  { id: "square", label: "Square", icon: ImagesLink.square },
  { id: "circular", label: "Circular", icon: ImagesLink.circular },
  { id: "oval", label: "Oval", icon: ImagesLink.oval },
  { id: "kidney", label: "Kidney/Curved", icon: ImagesLink.kidney },
  { id: "l_shaped", label: "L-Shaped", icon: ImagesLink.lShaped },
  { id: "infinity_1", label: "Infinity - 1 Slide", icon: ImagesLink.infinity_1 },
  { id: "infinity_2", label: "Infinity - 2 Slide", icon: ImagesLink.infinity_2 },
  { id: "infinity_3", label: "Infinity - 3 Slide", icon: ImagesLink.infinity_3 },
  { id: "special_lagoon", label: "Special / Lagoon", icon: ImagesLink.specialLagoon },
];

export const maxPoolPhotos = 4;

type Specs = NonNullable<PoolOnboardingBody["specifications"]>;

/** App labels -> backend enums (backend middleware/workflow-validation.js `poolOnboarding`). */
export const POOL_TYPE: Record<string, NonNullable<Specs["poolType"]>> = {
  Residential: "RESIDENTIAL",
  Commercial: "COMMERCIAL",
  "I don't know": "UNKNOWN",
};
export const WATER_TYPE: Record<string, NonNullable<Specs["waterType"]>> = {
  Saltwater: "SALTWATER",
  Chlorine: "CHLORINE",
  "I don't know": "UNKNOWN",
  Other: "OTHER",
};
export const SURFACE_TYPE: Record<string, NonNullable<Specs["surfaceType"]>> = {
  "Tile (Gresite)": "TILE",
  "Liner / Vinyl": "LINER_VINYL",
  "Polyester / Fibreglass": "POLYESTER_FIBREGLASS",
  "I don't know": "UNKNOWN",
  Other: "OTHER",
};
const SHAPE: Record<string, string> = {
  rectangular: "RECTANGULAR",
  square: "SQUARE",
  circular: "CIRCULAR",
  oval: "OVAL",
  kidney: "KIDNEY_CURVED",
  l_shaped: "L_SHAPED",
  infinity_1: "INFINITY_1_SIDE",
  infinity_2: "INFINITY_2_SIDE",
  infinity_3: "INFINITY_3_SIDE",
  special_lagoon: "SPECIAL_LAGOON",
};
/** reverse lookup: backend enum -> app label / id ("" when unknown) */
export const keyOf = (map: Record<string, string>, value?: string) => Object.keys(map).find((k) => map[k] === value) ?? "";

/**
 * The backend has two free-text fields where the website packs more than one answer, so the app packs them the
 * same way and a pool saved on either side opens correctly on the other:
 *   accessInstructions = "Gate code: 4920\n<access notes>"
 *   equipmentNotes     = "<notes>\n\nChecklist: Saltwater chlorinator, Heat pump / heater, ..."
 */
const GATE_PREFIX = "Gate code: ";
const CHECKLIST_PREFIX = "Checklist: ";
export const EQUIPMENT_CHECKLIST = [
  { key: "hasSaltChlorinator", label: "Saltwater chlorinator", text: "Saltwater chlorinator installed" },
  { key: "hasHeatPump", label: "Heat pump / heater", text: "Heat pump / pool heater installed" },
  { key: "hasAutoCover", label: "Automatic safety cover", text: "Automatic safety roller cover" },
  { key: "hasCleanerRobot", label: "Robotic vacuum", text: "Robotic pool vacuum present" },
] as const;
export type EquipmentFlag = (typeof EQUIPMENT_CHECKLIST)[number]["key"];

const packAccess = (gateCode: string, notes: string) =>
  [gateCode.trim() ? `${GATE_PREFIX}${gateCode.trim()}` : "", notes.trim()].filter(Boolean).join("\n");

const unpackAccess = (text = "") => {
  const [first = "", ...rest] = text.split("\n");
  return first.startsWith(GATE_PREFIX)
    ? { gateCode: first.slice(GATE_PREFIX.length), accessNotes: rest.join("\n") }
    : { gateCode: "", accessNotes: text };
};

const packEquipment = (notes: string, flags: Record<EquipmentFlag, boolean>) => {
  const picked = EQUIPMENT_CHECKLIST.filter((c) => flags[c.key]).map((c) => c.label);
  return [notes.trim(), picked.length ? `${CHECKLIST_PREFIX}${picked.join(", ")}` : ""].filter(Boolean).join("\n\n");
};

const unpackEquipment = (text = "") => {
  const lines = text.split("\n");
  const last = lines[lines.length - 1] ?? "";
  const hasList = last.startsWith(CHECKLIST_PREFIX);
  const labels = hasList ? last.slice(CHECKLIST_PREFIX.length).split(", ") : [];
  return {
    equipmentNotes: (hasList ? lines.slice(0, -1) : lines).join("\n").trim(),
    hasSaltChlorinator: labels.includes("Saltwater chlorinator"),
    hasHeatPump: labels.includes("Heat pump / heater"),
    hasAutoCover: labels.includes("Automatic safety cover"),
    hasCleanerRobot: labels.includes("Robotic vacuum"),
  };
};

/** "55000", "55,000", "55 000 litres" -> 55000; blank or not a positive number -> undefined (as on the website). */
const parseLitres = (t: string) => {
  const digits = t.replace(/[^\d]/g, "");
  const n = Number(digits);
  return digits && Number.isFinite(n) && n > 0 ? n : undefined;
};
/** "8", "8.5", "8,5" -> number; blank or not a positive number -> undefined. */
type SpecField = "volume" | "length" | "width" | "depth";

const parseMeasure = (t: string) => {
  const n = Number(t.trim().replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : undefined;
};

export interface PoolRegistrationState {
  currentStep: number;
  isLoading: boolean;

  /** id of the pool created by the first POST /onboarding/pool; later saves update that pool */
  poolId: string;

  // Step 1
  address: string;
  postalCode: string;
  /** free text, as on the website ("City / Province") */
  city: string;
  gateCode: string;
  accessNotes: string;
  /** set only by picking a Google suggestion; typing the address again clears it */
  coords: { lat: number; lng: number } | null;
  addressError: string;

  // Step 2
  volume: string;
  length: string;
  width: string;
  depth: string;
  /** volume and the three dimensions are required (owner, 2026-12-05) */
  specErrors: Record<SpecField, string>;
  selectedPoolType: string;
  selectedWaterTreatment: string;
  selectedSurfaceFinish: string;

  // Step 3
  selectedPoolShape: string;

  // Step 4 (local file uris until the step is saved, then server urls)
  poolPhotos: string[];

  // Step 5
  equipmentNotes: string;
  hasSaltChlorinator: boolean;
  hasHeatPump: boolean;
  hasAutoCover: boolean;
  hasCleanerRobot: boolean;

  /** the backend's confirmation text from the submit call, shown on the last screen */
  submitMessage: string;
}

const initialState: PoolRegistrationState = {
  currentStep: 1,
  isLoading: false,
  poolId: "",
  address: "",
  postalCode: "",
  city: "",
  gateCode: "",
  accessNotes: "",
  coords: null,
  addressError: "",
  volume: "",
  length: "",
  width: "",
  depth: "",
  specErrors: { volume: "", length: "", width: "", depth: "" },
  // like the website, the chips are not required: "not sure" and a rectangle until the customer says otherwise
  selectedPoolType: NOT_SURE,
  selectedWaterTreatment: NOT_SURE,
  selectedSurfaceFinish: NOT_SURE,
  selectedPoolShape: "rectangular",
  poolPhotos: [],
  equipmentNotes: "",
  hasSaltChlorinator: false,
  hasHeatPump: false,
  hasAutoCover: false,
  hasCleanerRobot: false,
  submitMessage: "",
};

let state: PoolRegistrationState = initialState;
const listeners = new Set<() => void>();

function setState(patch: Partial<PoolRegistrationState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function usePoolRegistration(): PoolRegistrationState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );
}

export const getPoolRegistration = () => state;

/** Controller onClose(): clears everything (call after the flow ends). */
export function resetPoolRegistration() {
  setState({ ...initialState });
}

// ─── Save / resume (POST /onboarding/pool, GET /onboarding) ───────
interface SavedPool {
  _id: string;
  status?: string;
  propertyId?: { address?: string; city?: string; postalCode?: string; location?: { lat?: number; lng?: number } } | string | null;
  accessInstructions?: string;
  poolType?: string;
  volumeM3?: number;
  length?: number;
  width?: number;
  depth?: number;
  waterType?: string;
  surfaceType?: string;
  shape?: string;
  photos?: string[];
  equipmentNotes?: string;
}

const numText = (n?: number | null) => (n === undefined || n === null ? "" : String(n));

/**
 * Resume the wizard from GET /onboarding (same rule as the website): fills the store from the customer's unsubmitted
 * pool; everything saved and only the submit left -> the review screen, otherwise the first step with the saved
 * answers in place. No pool yet -> clean store and the first step.
 */
export function resumeRegistration(status: OnboardingStatus): string {
  const pool = (status.pools as unknown as SavedPool[]).find((p) => p.status === "DRAFT" || p.status === "PENDING_VERIFICATION");
  if (!pool) {
    resetPoolRegistration();
    return "/(auth)/pool-location";
  }
  const property = typeof pool.propertyId === "object" && pool.propertyId ? pool.propertyId : {};
  const access = unpackAccess(pool.accessInstructions);
  setState({
    ...initialState,
    poolId: pool._id,
    address: property.address ?? "",
    city: property.city ?? "",
    postalCode: property.postalCode ?? "",
    coords:
      typeof property.location?.lat === "number" && typeof property.location?.lng === "number"
        ? { lat: property.location.lat, lng: property.location.lng }
        : null,
    gateCode: access.gateCode,
    accessNotes: access.accessNotes,
    // the backend stores cubic metres, the app asks for litres
    volume: pool.volumeM3 ? String(Math.round(pool.volumeM3 * 1000)) : "",
    length: numText(pool.length),
    width: numText(pool.width),
    depth: numText(pool.depth),
    selectedPoolType: keyOf(POOL_TYPE, pool.poolType) || NOT_SURE,
    selectedWaterTreatment: keyOf(WATER_TYPE, pool.waterType) || NOT_SURE,
    selectedSurfaceFinish: keyOf(SURFACE_TYPE, pool.surfaceType) || NOT_SURE,
    selectedPoolShape: keyOf(SHAPE, pool.shape) || "rectangular",
    poolPhotos: pool.photos ?? [],
    ...unpackEquipment(pool.equipmentNotes),
  });
  return status.nextStep === "SUBMIT_FOR_REVIEW" && state.address ? "/(auth)/confirmation" : "/(auth)/pool-location";
}

const isUploaded = (u: string) => /^(https?:\/\/|\/uploads\/)/.test(u);

/** Strict body of POST /onboarding/pool from everything entered so far (same shape the website sends). */
function buildBody(submit: boolean): PoolOnboardingBody {
  const s = state;
  const volumeLitres = parseLitres(s.volume);
  const length = parseMeasure(s.length);
  const width = parseMeasure(s.width);
  const depth = parseMeasure(s.depth);
  const specifications: Specs = {
    poolType: POOL_TYPE[s.selectedPoolType],
    waterType: WATER_TYPE[s.selectedWaterTreatment],
    surfaceType: SURFACE_TYPE[s.selectedSurfaceFinish],
    ...(volumeLitres ? { volumeLitres } : null),
    ...(length ? { length } : null),
    ...(width ? { width } : null),
    ...(depth ? { depth } : null),
  };
  return {
    ...(s.poolId ? { poolId: s.poolId } : null),
    location: {
      address: s.address.trim(),
      city: s.city.trim(),
      postalCode: s.postalCode.trim(),
      accessInstructions: packAccess(s.gateCode, s.accessNotes),
      ...(s.coords ? { location: s.coords } : null),
    },
    specifications,
    shape: SHAPE[s.selectedPoolShape],
    // photos still being picked are local files: they go up with the photos step's save
    ...(s.poolPhotos.every(isUploaded) ? { photos: s.poolPhotos } : null),
    equipmentNotes: packEquipment(s.equipmentNotes, s),
    submit,
  };
}

/** Saves the wizard so far (or submits it) and keeps the pool id the backend returns. */
async function savePool(submit = false) {
  const res = await reduxStore.dispatch(onboardingApi.endpoints.savePoolOnboarding.initiate(buildBody(submit))).unwrap();
  setState({ poolId: res.data.pool._id });
  return res.data;
}

/** One wizard step: `before` (uploads), save progress, then open the next screen. */
async function saveAndGo(step: number, route: string, before?: () => Promise<void>) {
  setState({ isLoading: true });
  try {
    await before?.();
    await savePool();
    setState({ currentStep: step });
    router.push(route as never);
  } catch (e) {
    errorMsg("Error", getErrorMessage(e));
  } finally {
    setState({ isLoading: false });
  }
}

// ─── Step 1 ───────────────────────────────────────────────────────
export function setAddress(value: string) {
  // the coordinates belong to the picked suggestion: editing the text invalidates them
  setState({ address: value, coords: null, ...(state.addressError ? { addressError: "" } : null) });
}
/** A Google suggestion was picked: fill the address fields and keep its coordinates. */
export function applyPickedPlace(p: { street: string; formattedAddress: string; postalCode: string; city: string; lat: number; lng: number }) {
  setState({
    address: p.street || p.formattedAddress,
    ...(p.postalCode ? { postalCode: p.postalCode } : null),
    ...(p.city ? { city: p.city } : null),
    coords: { lat: p.lat, lng: p.lng },
    addressError: "",
  });
}
export function setPostalCode(value: string) {
  setState({ postalCode: value });
}
export function setCity(value: string) {
  setState({ city: value });
}
export function setGateCode(value: string) {
  setState({ gateCode: value });
}
export function setAccessNotes(value: string) {
  setState({ accessNotes: value });
}

export async function continueFromPoolLocation() {
  // the address is the one thing the backend needs to create the pool (the website asks for nothing else)
  if (state.address.trim().length === 0) {
    setState({ addressError: "Enter the pool address" });
    return;
  }
  setState({ addressError: "" });

  await saveAndGo(2, "/(auth)/pool-specifications");
}

// ─── Step 2 ───────────────────────────────────────────────────────
const clearSpecError = (field: SpecField) =>
  state.specErrors[field] ? { specErrors: { ...state.specErrors, [field]: "" } } : null;
export function setVolume(value: string) {
  setState({ volume: value, ...clearSpecError("volume") });
}
export function setLength(value: string) {
  setState({ length: value, ...clearSpecError("length") });
}
export function setWidth(value: string) {
  setState({ width: value, ...clearSpecError("width") });
}
export function setDepth(value: string) {
  setState({ depth: value, ...clearSpecError("depth") });
}
export function selectPoolType(value: string) {
  setState({ selectedPoolType: value });
}
export function selectWaterTreatment(value: string) {
  setState({ selectedWaterTreatment: value });
}
export function selectSurfaceFinish(value: string) {
  setState({ selectedSurfaceFinish: value });
}

export async function continueFromPoolSpecifications() {
  const check = (value: string, parsed: number | undefined, unit: string) =>
    !value.trim() ? "Required" : parsed === undefined ? `Enter ${unit} as a number` : "";
  const specErrors = {
    volume: check(state.volume, parseLitres(state.volume), "litres"),
    length: check(state.length, parseMeasure(state.length), "metres"),
    width: check(state.width, parseMeasure(state.width), "metres"),
    depth: check(state.depth, parseMeasure(state.depth), "metres"),
  };
  setState({ specErrors });
  if (Object.values(specErrors).some(Boolean)) return;

  await saveAndGo(3, "/(auth)/pool-shape");
}

// ─── Step 3 ───────────────────────────────────────────────────────
export function selectPoolShape(value: string) {
  setState({ selectedPoolShape: value });
}

export async function continueFromPoolShape() {
  await saveAndGo(4, "/(auth)/pool-photos");
}

// ─── Step 4 ───────────────────────────────────────────────────────
export async function pickPoolPhotos() {
  if (state.poolPhotos.length >= maxPoolPhotos) {
    errorMsg("Limit reached", `You can upload up to ${maxPoolPhotos} photos`);
    return;
  }

  const remaining = maxPoolPhotos - state.poolPhotos.length;

  // Flutter pickMultiImage(imageQuality: 80): no selection limit, extras are dropped afterwards
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsMultipleSelection: true,
    selectionLimit: 0,
    quality: 0.8,
  });

  if (result.canceled || result.assets.length === 0) return;
  const picked = result.assets;

  setState({ poolPhotos: [...state.poolPhotos, ...picked.slice(0, remaining).map((a) => a.uri)] });

  if (picked.length > remaining) {
    errorMsg("Limit reached", `Only first ${remaining} photo(s) added (max ${maxPoolPhotos} total)`);
  }
}

export function removePoolPhoto(index: number) {
  setState({ poolPhotos: state.poolPhotos.filter((_, i) => i !== index) });
}

export async function continueFromPoolPhotos() {
  await saveAndGo(5, "/(auth)/equipment-notes", async () => {
    // local picks go up first (POST /uploads); the save then carries their server URLs
    const urls = await uploadImages(
      (form) => reduxStore.dispatch(uploadApi.endpoints.uploadFiles.initiate(form)),
      state.poolPhotos,
      "pool",
    );
    setState({ poolPhotos: urls });
  });
}

// ─── Step 5 ───────────────────────────────────────────────────────
export function setEquipmentNotes(value: string) {
  setState({ equipmentNotes: value });
}
export function toggleEquipment(key: EquipmentFlag) {
  setState({ [key]: !state[key] } as Partial<PoolRegistrationState>);
}

export async function continueFromEquipmentNotes() {
  await saveAndGo(6, "/(auth)/confirmation");
}

// ─── Step 6 ───────────────────────────────────────────────────────
export async function submitForReview() {
  setState({ isLoading: true });
  try {
    const saved = await savePool(true);
    setState({ submitMessage: saved.message ?? "" });
    // Get.offAllNamed(AppRoutes.ALL_SET)
    if (router.canDismiss()) router.dismissAll();
    router.replace("/(auth)/all-set");
  } catch (e) {
    errorMsg("Error", getErrorMessage(e));
  } finally {
    setState({ isLoading: false });
  }
}

export function editSection(
  route: "/(auth)/pool-location" | "/(auth)/pool-specifications" | "/(auth)/pool-shape" | "/(auth)/pool-photos",
) {
  router.push(route);
}
