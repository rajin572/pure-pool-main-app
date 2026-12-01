import { baseApi } from "@/api/baseApi";
import { ENDPOINTS } from "@/api/endpoints";
import type { ApiResponse, OnboardingStatus } from "@/api/types";

/** Body of POST /onboarding/pool (strict on the backend: exactly these keys). */
export interface PoolOnboardingBody {
  /** returned by the first save; without it every call creates another pool */
  poolId?: string;
  location: {
    address: string;
    city?: string;
    postalCode?: string;
    accessInstructions?: string;
    /** coordinates of a picked Google suggestion; omitted when the address was typed by hand */
    location?: { lat: number; lng: number };
  };
  specifications?: {
    poolType?: "RESIDENTIAL" | "COMMERCIAL" | "UNKNOWN";
    volumeLitres?: number;
    length?: number;
    width?: number;
    depth?: number;
    waterType?: "SALTWATER" | "CHLORINE" | "UNKNOWN" | "OTHER";
    surfaceType?: "TILE" | "LINER_VINYL" | "POLYESTER_FIBREGLASS" | "UNKNOWN" | "OTHER";
  };
  shape?: string;
  photos?: string[];
  equipmentNotes?: string;
  submit?: boolean;
}

export interface PoolOnboardingResult {
  pool: { _id: string };
  missingFields?: string[];
  message: string;
}

/** Pool registration progress and the save / submit call of the wizard. */
export const onboardingApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    getOnboarding: b.query<ApiResponse<OnboardingStatus>, void>({
      query: () => ENDPOINTS.onboarding,
      providesTags: ["Onboarding"],
    }),
    /** Save progress (no `submit`) or submit for review (`submit: true`). */
    savePoolOnboarding: b.mutation<ApiResponse<PoolOnboardingResult>, PoolOnboardingBody>({
      query: (body) => ({ url: ENDPOINTS.onboardingPool, method: "POST", body }),
      invalidatesTags: ["Onboarding"],
    }),
  }),
});

export const { useGetOnboardingQuery, useSavePoolOnboardingMutation } = onboardingApi;
