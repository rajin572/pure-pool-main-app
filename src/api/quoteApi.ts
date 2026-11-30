import { baseApi } from "@/api/baseApi";
import { ENDPOINTS } from "@/api/endpoints";
import type { Quote, QuoteListQuery, QuoteRespondBody, QuoteRespondResult } from "@/api/quoteTypes";
import type { ApiResponse } from "@/api/types";

/** Quotes sent to the signed-in customer. Every action refreshes the list and the detail (tag `Quote`). */
export const quoteApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    /** `GET /quotes?tab=` → data[] + meta { page, limit, total, counts: { SENT, ACCEPTED, DECLINED, ... } } */
    getQuotes: b.query<ApiResponse<Quote[]>, QuoteListQuery>({
      query: ({ tab, page = 1, limit = 20 }) => ({ url: ENDPOINTS.quotes, params: { tab, page, limit } }),
      providesTags: ["Quote"],
    }),
    getQuote: b.query<ApiResponse<Quote>, string>({
      query: (id) => ENDPOINTS.quote(id),
      providesTags: ["Quote"],
    }),
    respondQuote: b.mutation<ApiResponse<QuoteRespondResult>, { id: string; body: QuoteRespondBody }>({
      query: ({ id, body }) => ({ url: ENDPOINTS.quoteRespond(id), method: "POST", body }),
      invalidatesTags: ["Quote", "Contract", "Notification"],
    }),
    repairSignQuote: b.mutation<ApiResponse<{ quote: Quote }>, { id: string; signerName: string }>({
      query: ({ id, signerName }) => ({
        url: ENDPOINTS.quoteRepairSign(id),
        method: "POST",
        body: { agree: true, signerName },
      }),
      invalidatesTags: ["Quote"],
    }),
    reopenQuote: b.mutation<ApiResponse<Quote>, string>({
      query: (id) => ({ url: ENDPOINTS.quoteReopen(id), method: "POST" }),
      invalidatesTags: ["Quote"],
    }),
  }),
});

export const {
  useGetQuotesQuery,
  useGetQuoteQuery,
  useRespondQuoteMutation,
  useRepairSignQuoteMutation,
  useReopenQuoteMutation,
} = quoteApi;
