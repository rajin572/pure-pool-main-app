import { baseApi } from "@/api/baseApi";
import { ENDPOINTS } from "@/api/endpoints";
import type { ApiResponse } from "@/api/types";

/** `GET /plans` (customers only get the active plans, sorted by price). */
export interface Plan {
  _id?: string;
  id?: string;
  name: string;
  annualPrice: number;
  currency?: string;
  visitsPerYear: number;
  description?: string;
}

export const catalogApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    getPlans: b.query<ApiResponse<Plan[]>, void>({
      query: () => ENDPOINTS.plans,
      providesTags: ["Plan"],
    }),
  }),
});

export const { useGetPlansQuery } = catalogApi;
