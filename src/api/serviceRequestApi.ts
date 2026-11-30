import { baseApi } from "@/api/baseApi";
import { ENDPOINTS } from "@/api/endpoints";
import type {
  CreateServiceRequestBody,
  CreateServiceRequestResult,
  ServiceRequest,
  ServiceRequestDetail,
  ServiceRequestListQuery,
} from "@/api/serviceRequestTypes";
import type { ApiResponse } from "@/api/types";

/** Customer service requests (task 10): create, list, detail, cancel. Every change refreshes the list and the detail (tag `ServiceRequest`). */
export const serviceRequestApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    /** `GET /service-requests?tab=&page=&limit=` -> data[] + meta { page, limit, total, counts } */
    getServiceRequests: b.query<ApiResponse<ServiceRequest[]>, ServiceRequestListQuery | void>({
      query: (arg) => ({ url: ENDPOINTS.serviceRequests, params: { page: 1, limit: 20, ...(arg ?? {}) } }),
      providesTags: ["ServiceRequest"],
    }),
    getServiceRequest: b.query<ApiResponse<ServiceRequestDetail>, string>({
      query: (id) => ENDPOINTS.serviceRequest(id),
      providesTags: ["ServiceRequest"],
    }),
    createServiceRequest: b.mutation<ApiResponse<CreateServiceRequestResult>, CreateServiceRequestBody>({
      query: (body) => ({ url: ENDPOINTS.serviceRequests, method: "POST", body }),
      invalidatesTags: ["ServiceRequest"],
    }),
    cancelServiceRequest: b.mutation<ApiResponse<ServiceRequest>, { id: string; reason?: string }>({
      query: ({ id, reason }) => ({
        url: ENDPOINTS.serviceRequestCancel(id),
        method: "POST",
        body: reason ? { reason } : {},
      }),
      invalidatesTags: ["ServiceRequest"],
    }),
  }),
});

export const {
  useGetServiceRequestsQuery,
  useGetServiceRequestQuery,
  useCreateServiceRequestMutation,
  useCancelServiceRequestMutation,
} = serviceRequestApi;
