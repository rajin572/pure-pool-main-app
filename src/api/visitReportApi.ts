import { baseApi } from "@/api/baseApi";
import { ENDPOINTS } from "@/api/endpoints";
import type { ApiResponse } from "@/api/types";
import type { VisitReport, VisitReportListQuery, VisitReportRow } from "@/api/visitReportTypes";

/** Approved visit reports of the signed-in customer's pools (task 09: History, Home recent activity). */
export const visitReportApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    /** `GET /visit-reports?limit=` (the backend defaults to 100 and sorts by last update) */
    getVisitReports: b.query<ApiResponse<VisitReportRow[]>, VisitReportListQuery | void>({
      query: (arg) => ({ url: ENDPOINTS.visitReports, params: arg ?? undefined }),
      providesTags: ["VisitReport"],
    }),
    getVisitReport: b.query<ApiResponse<VisitReport>, string>({
      query: (id) => ENDPOINTS.visitReport(id),
      providesTags: (_r, _e, id) => [{ type: "VisitReport", id }],
    }),
  }),
});

export const { useGetVisitReportsQuery, useGetVisitReportQuery } = visitReportApi;
