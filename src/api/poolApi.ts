import { baseApi } from "@/api/baseApi";
import { ENDPOINTS } from "@/api/endpoints";
import type {
  ApiResponse,
  DocumentQuery,
  PoolDetails,
  PoolDocument,
  PoolEquipment,
  PoolListItem,
  PoolWater,
} from "@/api/types";

/** Pools (task 06): `GET /pools`, `/pools/:id`, `/pools/:id/water`, `/pools/:id/equipment` and `GET /documents`. */
export const poolApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    getPools: b.query<ApiResponse<PoolListItem[]>, void>({
      query: () => ({ url: ENDPOINTS.pools, params: { limit: 100 } }),
      providesTags: ["Pool"],
    }),
    getPool: b.query<ApiResponse<PoolDetails>, string>({
      query: (id) => ENDPOINTS.pool(id),
      providesTags: (_r, _e, id) => [{ type: "Pool", id }],
    }),
    getPoolWater: b.query<ApiResponse<PoolWater>, string>({
      query: (id) => ENDPOINTS.poolWater(id),
      providesTags: (_r, _e, id) => [{ type: "Pool", id }],
    }),
    getPoolEquipment: b.query<ApiResponse<PoolEquipment[]>, string>({
      query: (id) => ({ url: ENDPOINTS.poolEquipment(id), params: { limit: 100 } }),
      providesTags: (_r, _e, id) => [{ type: "Pool", id }],
    }),
    /** `PUT /pools/:id/visit-slot`: weekly visit day and time (visits from tomorrow move with it). */
    setVisitSlot: b.mutation<
      ApiResponse<{ weekDay: number; startTime: string; moved: { cancelled: number; created: number } | null }>,
      { poolId: string; weekDay: number; startTime: string }
    >({
      query: ({ poolId, ...body }) => ({ url: `${ENDPOINTS.pool(poolId)}/visit-slot`, method: "PUT", body }),
      invalidatesTags: (_r, _e, arg) => [{ type: "Pool", id: arg.poolId }, "VisitReport"],
    }),
    getDocuments: b.query<ApiResponse<PoolDocument[]>, DocumentQuery | void>({
      query: (arg) => ({ url: ENDPOINTS.documents, params: { limit: 100, ...(arg ?? {}) } }),
      providesTags: ["Document"],
    }),
  }),
});

export const {
  useGetPoolsQuery,
  useGetPoolQuery,
  useGetPoolWaterQuery,
  useGetPoolEquipmentQuery,
  useGetDocumentsQuery,
  useSetVisitSlotMutation,
} = poolApi;
