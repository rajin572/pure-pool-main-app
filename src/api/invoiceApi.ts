import { baseApi } from "@/api/baseApi";
import { ENDPOINTS } from "@/api/endpoints";
import type { Invoice, InvoiceListQuery } from "@/api/invoiceTypes";
import type { ApiResponse } from "@/api/types";

/** Invoices of the signed-in customer (read only; paying is not available in the app yet). Tag `Invoice`. */
export const invoiceApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    /** `GET /invoices?tab=&page=&limit=` → data[] + meta { page, limit, total, counts: { all, paid, waiting, overdue, outstanding } } */
    getInvoices: b.query<ApiResponse<Invoice[]>, InvoiceListQuery>({
      query: ({ tab, page = 1, limit = 20 }) => ({ url: ENDPOINTS.invoices, params: { tab, page, limit } }),
      providesTags: ["Invoice"],
    }),
    getInvoice: b.query<ApiResponse<Invoice>, string>({
      query: (id) => ENDPOINTS.invoice(id),
      providesTags: ["Invoice"],
    }),
  }),
});

export const { useGetInvoicesQuery, useGetInvoiceQuery } = invoiceApi;
