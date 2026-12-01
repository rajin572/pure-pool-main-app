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

export const cityOptions = ["Marbella", "Malaga", "Estepona", "Fuengirola", "Benalmadena"];
export const poolTypeOptions = ["Residential", "Commercial", "I don't know"];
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

export interface PoolRegistrationState {
  currentStep: number;
  isLoading: boolean;

  /** id of the pool created by the first POST /onboarding/pool; later saves update that pool */
  poolId: string;

  // Step 1
  address: string;
  postalCode: string;
  accessInstructions: string;
  selectedCity: string;
  /** set only by picking a Google suggestion; typing the address again clears it */
  coords: { lat: number; lng: number } | null;
  addressError: string;
  cityError: string;
  postalCodeError: string;

  // Step 2
  volume: string;
  length: string;
  width: string;
  depth: string;
  selectedPoolType: string;
  poolTypeError: string;
  selectedWaterTreatment: string;
  waterTreatmentError: string;
  selectedSurfaceFinish: string;
  surfaceFinishError: string;

  // Step 3
  selectedPoolShape: string;
  poolShapeError: string;

  // Step 4 (local file uris until the step is saved, then server urls)
  poolPhotos: string[];

  // Step 5
  equipmentNotes: string;
}

const initialState: PoolRegistrationState = {
  currentStep: 1,
  isLoading: false,
  poolId: "",
  address: "",
  postalCode: "",
  accessInstructions: "",
  selectedCity: "",
  coords: null,
  addressError: "",
  cityError: "",
  postalCodeError: "",
  volume: "",
  length: "",
  width: "",
  depth: "",
  selectedPoolType: "",
  poolTypeError: "",
  selectedWaterTreatment: "",
  waterTreatmentError: "",
  selectedSurfaceFinish: "",
  surfaceFinishError: "",
  selectedPoolShape: "",
  poolShapeError: "",
  poolPhotos: [],
  equipmentNotes: "",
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
 * Resume the wizard from GET /onboarding: fills the store from the customer's unsubmitted pool and returns the
 * first screen that still needs input (everything required is filled -> the confirmation screen).
 * No pool yet -> clean store and the first step.
 */
export function resumeRegistration(status: OnboardingStatus): string {
  const pool = (status.pools as unknown as SavedPool[]).find((p) => p.status === "DRAFT" || p.status === "PENDING_VERIFICATION");
  if (!pool) {
    resetPoolRegistration();
    return "/(auth)/pool-location";
  }
  const property = typeof pool.propertyId === "object" && pool.propertyId ? pool.propertyId : {};
  setState({
    ...initialState,
    poolId: pool._id,
    address: property.address ?? "",
    selectedCity: property.city ?? "",
    postalCode: property.postalCode ?? "",
    coords:
      typeof property.location?.lat === "number" && typeof property.location?.lng === "number"
        ? { lat: property.location.lat, lng: property.location.lng }
        : null,
    accessInstructions: pool.accessInstructions ?? "",
    // the backend stores cubic metres, the app asks for litres
    volume: pool.volumeM3 === undefined || pool.volumeM3 === null ? "" : String(Math.round(pool.volumeM3 * 1000)),
    length: numText(pool.length),
    width: numText(pool.width),
    depth: numText(pool.depth),
    selectedPoolType: keyOf(POOL_TYPE, pool.poolType),
    selectedWaterTreatment: keyOf(WATER_TYPE, pool.waterType),
    selectedSurfaceFinish: keyOf(SURFACE_TYPE, pool.surfaceType),
    selectedPoolShape: keyOf(SHAPE, pool.shape),
    poolPhotos: pool.photos ?? [],
    equipmentNotes: pool.equipmentNotes ?? "",
  });
  if (!state.address || !state.selectedCity || !state.postalCode) return "/(auth)/pool-location";
  if (!state.selectedPoolType || !state.selectedWaterTreatment || !state.selectedSurfaceFinish) {
    return "/(auth)/pool-specifications";
  }
  if (!state.selectedPoolShape) return "/(auth)/pool-shape";
  return "/(auth)/confirmation";
}

/** "" -> undefined, "12,5" -> 12.5, anything that is not a non-negative number -> NaN */
function parseNumber(value: string): number | undefined {
  const t = value.trim().replace(",", ".");
  if (!t) return undefined;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : NaN;
}

const isUploaded = (u: string) => /^(https?:\/\/|\/uploads\/)/.test(u);

/** Strict body of POST /onboarding/pool from everything entered so far (empty fields are left out). */
function buildBody(submit: boolean): PoolOnboardingBody {
  const s = state;
  const specifications: Specs = {};
  const volumeLitres = parseNumber(s.volume);
  const length = parseNumber(s.length);
  const width = parseNumber(s.width);
  const depth = parseNumber(s.depth);
  if (volumeLitres !== undefined) specifications.volumeLitres = volumeLitres;
  if (length !== undefined) specifications.length = length;
  if (width !== undefined) specifications.width = width;
  if (depth !== undefined) specifications.depth = depth;
  if (s.selectedPoolType) specifications.poolType = POOL_TYPE[s.selectedPoolType];
  if (s.selectedWaterTreatment) specifications.waterType = WATER_TYPE[s.selectedWaterTreatment];
  if (s.selectedSurfaceFinish) specifications.surfaceType = SURFACE_TYPE[s.selectedSurfaceFinish];
  return {
    ...(s.poolId ? { poolId: s.poolId } : null),
    location: {
      address: s.address.trim(),
      ...(s.selectedCity ? { city: s.selectedCity } : null),
      ...(s.postalCode.trim() ? { postalCode: s.postalCode.trim() } : null),
      ...(s.accessInstructions.trim() ? { accessInstructions: s.accessInstructions.trim() } : null),
      ...(s.coords ? { location: s.coords } : null),
    },
    specifications,
    ...(s.selectedPoolShape ? { shape: SHAPE[s.selectedPoolShape] } : null),
    // photos still being picked are local files: they go up with the photos step's save
    ...(s.poolPhotos.every(isUploaded) ? { photos: s.poolPhotos } : null),
    equipmentNotes: s.equipmentNotes.trim(),
    ...(submit ? { submit: true } : null),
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
/** A Google suggestion was picked: fill the address fields and keep its coordinates. The city is only set when it is one of the app's cities. */
export function applyPickedPlace(p: { street: string; formattedAddress: string; postalCode: string; city: string; lat: number; lng: number }) {
  const norm = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const city = cityOptions.find((c) => norm(c) === norm(p.city));
  setState({
    address: p.street || p.formattedAddress,
    ...(p.postalCode ? { postalCode: p.postalCode } : null),
    ...(city ? { selectedCity: city } : null),
    coords: { lat: p.lat, lng: p.lng },
    addressError: "",
    ...(p.postalCode ? { postalCodeError: "" } : null),
    ...(city ? { cityError: "" } : null),
  });
}
export function setPostalCode(value: string) {
  setState({ postalCode: value, ...(state.postalCodeError ? { postalCodeError: "" } : null) });
}
export function setAccessInstructions(value: string) {
  setState({ accessInstructions: value });
}
export function setCity(value: string) {
  setState({ selectedCity: value, cityError: "" });
}

function validateAddress() {
  if (state.address.trim().length === 0) {
    setState({ addressError: "Pool address is required" });
    return false;
  }
  setState({ addressError: "" });
  return true;
}
function validateCity() {
  if (state.selectedCity.length === 0) {
    setState({ cityError: "Please select a city" });
    return false;
  }
  setState({ cityError: "" });
  return true;
}
function validatePostalCode() {
  if (state.postalCode.trim().length === 0) {
    setState({ postalCodeError: "Postal code is required" });
    return false;
  }
  setState({ postalCodeError: "" });
  return true;
}

export async function continueFromPoolLocation() {
  const a = validateAddress();
  const b = validateCity();
  const c = validatePostalCode();
  if (!(a && b && c)) return;

  await saveAndGo(2, "/(auth)/pool-specifications");
}

// ─── Step 2 ───────────────────────────────────────────────────────
export function setVolume(value: string) {
  setState({ volume: value });
}
export function setLength(value: string) {
  setState({ length: value });
}
export function setWidth(value: string) {
  setState({ width: value });
}
export function setDepth(value: string) {
  setState({ depth: value });
}
export function selectPoolType(value: string) {
  setState({ selectedPoolType: value, poolTypeError: "" });
}
export function selectWaterTreatment(value: string) {
  setState({ selectedWaterTreatment: value, waterTreatmentError: "" });
}
export function selectSurfaceFinish(value: string) {
  setState({ selectedSurfaceFinish: value, surfaceFinishError: "" });
}

export async function continueFromPoolSpecifications() {
  const a = state.selectedPoolType.length > 0;
  const b = state.selectedWaterTreatment.length > 0;
  const c = state.selectedSurfaceFinish.length > 0;
  setState({
    poolTypeError: a ? "" : "Please select pool type",
    waterTreatmentError: b ? "" : "Please select water treatment",
    surfaceFinishError: c ? "" : "Please select surface finish",
  });
  if (!(a && b && c)) return;

  if ([state.volume, state.length, state.width, state.depth].some((v) => Number.isNaN(parseNumber(v)))) {
    errorMsg("Error", "Volume and dimensions must be valid numbers");
    return;
  }

  await saveAndGo(3, "/(auth)/pool-shape");
}

// ─── Step 3 ───────────────────────────────────────────────────────
export function selectPoolShape(value: string) {
  setState({ selectedPoolShape: value, poolShapeError: "" });
}

export async function continueFromPoolShape() {
  if (state.selectedPoolShape.length === 0) {
    setState({ poolShapeError: "Please select a pool shape" });
    return;
  }
  setState({ poolShapeError: "" });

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

export async function continueFromEquipmentNotes() {
  await saveAndGo(6, "/(auth)/confirmation");
}

// ─── Step 6 ───────────────────────────────────────────────────────
export async function submitForReview() {
  setState({ isLoading: true });
  try {
    await savePool(true);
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
  route: "/(main)/edit-profile" | "/(auth)/pool-location" | "/(auth)/pool-specifications" | "/(auth)/pool-photos",
) {
  router.push(route);
}
