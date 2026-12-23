import { baseApi } from "@/api/baseApi";
import { ENDPOINTS } from "@/api/endpoints";
import type { ApiResponse } from "@/api/types";
import type { CreateWarrantyClaimBody, WarrantyClaim, WarrantyClaimListQuery } from "@/api/warrantyTypes";

/** Warranty claims of the signed-in customer (tag `WarrantyClaim`). A new claim also refreshes the machines (`Pool`) and the bell. */
export const warrantyApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    /** `GET /warranty-claims?tab=&poolId=&page=&limit=` -> data[] + meta { page, limit, total, counts } */
    getWarrantyClaims: b.query<ApiResponse<WarrantyClaim[]>, WarrantyClaimListQuery | void>({
      query: (arg) => ({ url: ENDPOINTS.warrantyClaims, params: { page: 1, limit: 20, ...(arg ?? {}) } }),
      providesTags: ["WarrantyClaim"],
    }),
    getWarrantyClaim: b.query<ApiResponse<WarrantyClaim>, string>({
      query: (id) => ENDPOINTS.warrantyClaim(id),
      providesTags: ["WarrantyClaim"],
    }),
    createWarrantyClaim: b.mutation<ApiResponse<WarrantyClaim>, CreateWarrantyClaimBody>({
      query: (body) => ({ url: ENDPOINTS.warrantyClaims, method: "POST", body }),
      invalidatesTags: ["WarrantyClaim", "Pool", "Notification"],
    }),
  }),
});

export const { useGetWarrantyClaimsQuery, useGetWarrantyClaimQuery, useCreateWarrantyClaimMutation } = warrantyApi;
