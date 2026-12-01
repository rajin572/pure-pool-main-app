import { baseApi } from "@/api/baseApi";
import { ENDPOINTS } from "@/api/endpoints";
import type { Invoice, InvoiceListQuery } from "@/api/invoiceTypes";
import type { ApiResponse } from "@/api/types";

/** Invoices of the signed-in customer and their card payment. Tag `Invoice`. */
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
    /** `POST /invoices/:id/payment-intent` (ISSUED only). The invoice itself changes later, on the Stripe webhook. */
    createPaymentIntent: b.mutation<ApiResponse<{ clientSecret: string; paymentIntentId: string }>, string>({
      query: (id) => ({ url: ENDPOINTS.invoicePaymentIntent(id), method: "POST" }),
    }),
  }),
});

export const { useGetInvoicesQuery, useGetInvoiceQuery, useCreatePaymentIntentMutation } = invoiceApi;
