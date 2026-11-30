import { baseApi } from "@/api/baseApi";
import type { Contract, SignContractBody, SignContractResult } from "@/api/contractTypes";
import { ENDPOINTS } from "@/api/endpoints";
import type { ApiResponse } from "@/api/types";

/** Contracts (task 07, contracts half): `GET /contracts`, `GET /contracts/:id`, `POST /contracts/:id/sign`. */
export const contractApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    /** A customer sees only their own contracts (newest first). A pending customer gets 403 ACCOUNT_PENDING_REVIEW. */
    getContracts: b.query<ApiResponse<Contract[]>, void>({
      query: () => ENDPOINTS.contracts,
      providesTags: ["Contract"],
    }),
    getContract: b.query<ApiResponse<Contract>, string>({
      query: (id) => ENDPOINTS.contract(id),
      providesTags: (_r, _e, id) => [{ type: "Contract", id }],
    }),
    signContract: b.mutation<ApiResponse<SignContractResult>, { id: string; body: SignContractBody }>({
      query: ({ id, body }) => ({ url: ENDPOINTS.contractSign(id), method: "POST", body }),
      // signing issues the first invoice (task 08) and may move the pool
      invalidatesTags: ["Contract", "Pool"],
    }),
  }),
});

export const { useGetContractsQuery, useGetContractQuery, useSignContractMutation } = contractApi;
